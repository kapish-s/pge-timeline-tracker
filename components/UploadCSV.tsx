'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

interface Props {
    onClose: () => void
    onSuccess: () => void
}

export default function UploadCSV({ onClose, onSuccess }: Props) {
    const [name, setName] = useState('')
    const [type, setType] = useState('Campaign')
    const [launchDate, setLaunchDate] = useState('')
    const [file, setFile] = useState<File | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [preview, setPreview] = useState<string[][]>([])

    const parseCSV = (text: string): string[][] => {
        return text
            .trim()
            .split('\n')
            .map(row => row.split(',').map(cell => cell.trim().replace(/^"|"$/g, '')))
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0]
        if (!f) return
        setFile(f)
        setError('')

        const reader = new FileReader()
        reader.onload = (ev) => {
            const text = ev.target?.result as string
            const rows = parseCSV(text)
            setPreview(rows.slice(0, 4))

            // Validate headers
            const headers = rows[0].map(h => h.toLowerCase())
            const required = ['day', 'date', 'task']
            const missing = required.filter(r => !headers.includes(r))
            if (missing.length > 0) {
                setError(`Missing required columns: ${missing.join(', ')}`)
                setFile(null)
            }
        }
        reader.readAsText(f)
    }

    const handleUpload = async () => {
        if (!name || !launchDate || !file) {
            setError('Please fill in all fields and select a file')
            return
        }

        setLoading(true)
        setError('')

        try {
            const text = await file.text()
            const rows = parseCSV(text)
            const headers = rows[0].map(h => h.toLowerCase())

            const getCol = (row: string[], col: string) => {
                const idx = headers.indexOf(col)
                return idx !== -1 ? row[idx] : ''
            }

            // Check if timeline with same name exists
            const { data: existing } = await supabase
                .from('timelines')
                .select('id')
                .eq('name', name)
                .single()

            let timelineId: string

            if (existing) {
                // Delete old tasks
                await supabase.from('tasks').delete().eq('timeline_id', existing.id)
                // Update timeline
                await supabase
                    .from('timelines')
                    .update({ type, launch_date: launchDate })
                    .eq('id', existing.id)
                timelineId = existing.id
            } else {
                // Create new timeline
                const { data: newTimeline, error: tlError } = await supabase
                    .from('timelines')
                    .insert({ name, type, launch_date: launchDate })
                    .select()
                    .single()

                if (tlError) throw tlError
                timelineId = newTimeline.id
            }

            // Insert tasks (skip header row)
            const taskRows = rows.slice(1).filter(row => row.some(cell => cell !== ''))
            const tasks = taskRows.map(row => {
                const timeVal = getCol(row, 'time')
                const ownerVal = getCol(row, 'owner')
                return {
                    timeline_id: timelineId,
                    day: getCol(row, 'day'),
                    date: getCol(row, 'date'),
                    time: timeVal || null,
                    task_name: getCol(row, 'task'),
                    owner: ownerVal || null,
                    is_complete: false,
                }
            })

            const { error: taskError } = await supabase.from('tasks').insert(tasks)
            if (taskError) throw taskError

            onSuccess()
            onClose()
        } catch (err: any) {
            setError(err.message || 'Upload failed. Please check your CSV format.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900">Upload Timeline</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
                </div>

                <div className="px-6 py-5 space-y-4">
                    {/* Timeline Name */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Timeline Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="e.g. April Newsletter"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    {/* Type */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                        <select
                            value={type}
                            onChange={e => setType(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option>Campaign</option>
                            <option>Newsletter</option>
                            <option>Project</option>
                        </select>
                    </div>

                    {/* Launch Date */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Launch Date</label>
                        <input
                            type="date"
                            value={launchDate}
                            onChange={e => setLaunchDate(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    {/* CSV Upload */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            CSV File
                        </label>
                        <p className="text-xs text-gray-400 mb-2">
                            Required columns: <code className="bg-gray-100 px-1 rounded">Day</code>, <code className="bg-gray-100 px-1 rounded">Date</code>, <code className="bg-gray-100 px-1 rounded">Task</code> — Optional: <code className="bg-gray-100 px-1 rounded">Time</code>, <code className="bg-gray-100 px-1 rounded">Owner</code>
                        </p>
                        <input
                            type="file"
                            accept=".csv"
                            onChange={handleFileChange}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                    </div>

                    {/* Preview */}
                    {preview.length > 0 && (
                        <div className="bg-gray-50 rounded-lg p-3 overflow-x-auto">
                            <p className="text-xs font-medium text-gray-500 mb-2">Preview (first 3 rows)</p>
                            <table className="text-xs w-full">
                                <thead>
                                    <tr>
                                        {preview[0].map((h, i) => (
                                            <th key={i} className="text-left pr-4 pb-1 font-medium text-gray-600">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {preview.slice(1).map((row, i) => (
                                        <tr key={i}>
                                            {row.map((cell, j) => (
                                                <td key={j} className="pr-4 py-0.5 text-gray-500">{cell}</td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {error && <p className="text-red-500 text-sm">{error}</p>}
                </div>

                <div className="px-6 py-4 border-t border-gray-200 flex gap-3 justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleUpload}
                        disabled={loading || !file || !name || !launchDate}
                        className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                        {loading ? 'Uploading...' : 'Upload'}
                    </button>
                </div>
            </div>
        </div>
    )
}