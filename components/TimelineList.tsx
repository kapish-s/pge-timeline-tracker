'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

interface Timeline {
  id: string
  name: string
  type: string
  launch_date: string
}

interface Props {
  onUploadClick: () => void
}

export default function TimelineList({ onUploadClick }: Props) {
  const [timelines, setTimelines] = useState<Timeline[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [editingTimeline, setEditingTimeline] = useState<Timeline | null>(null)
  const [editValues, setEditValues] = useState({ name: '', type: '', launch_date: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchTimelines()
  }, [])

  const fetchTimelines = async () => {
    const { data } = await supabase
      .from('timelines')
      .select('*')
      .order('name')
    setTimelines(data || [])
    setLoading(false)
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" and all its tasks? This cannot be undone.`)) return
    await supabase.from('timelines').delete().eq('id', id)
    setTimelines(timelines.filter(t => t.id !== id))
  }

  const startEdit = (t: Timeline) => {
    setEditingTimeline(t)
    setEditValues({ name: t.name, type: t.type, launch_date: t.launch_date })
  }

  const saveEdit = async () => {
    if (!editingTimeline) return
    setSaving(true)
    await supabase
      .from('timelines')
      .update({
        name: editValues.name,
        type: editValues.type,
        launch_date: editValues.launch_date,
      })
      .eq('id', editingTimeline.id)
    setTimelines(timelines.map(t =>
      t.id === editingTimeline.id ? { ...t, ...editValues } : t
    ))
    setEditingTimeline(null)
    setSaving(false)
  }

  const filtered = timelines.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase())
  )

  const grouped = {
    Campaign: filtered.filter(t => t.type === 'Campaign'),
    Newsletter: filtered.filter(t => t.type === 'Newsletter'),
    Project: filtered.filter(t => t.type === 'Project'),
  }

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"

  return (
    <>
      <div className="w-64 shrink-0 bg-white border-r border-gray-200 flex flex-col overflow-y-auto">
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={onUploadClick}
            className="w-full bg-blue-600 text-white py-2 px-3 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            + Upload Timeline
          </button>
        </div>

        <div className="p-4 border-b border-gray-200">
          <input
            type="text"
            placeholder="Search timelines..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : (
            Object.entries(grouped).map(([type, items]) =>
              items.length > 0 ? (
                <div key={type}>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    {type}s
                  </p>
                  <ul className="space-y-1">
                    {items.map(t => (
                      <li key={t.id} className="group relative">
                        <Link
                          href={`/timeline/${t.id}`}
                          className="block px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors pr-14"
                        >
                          <span className="font-medium">{t.name}</span>
                          <span className="block text-xs text-gray-400 mt-0.5">
                            Launch: {new Date(t.launch_date + 'T00:00:00').toLocaleDateString()}
                          </span>
                        </Link>
                        <div className="absolute right-2 top-2 hidden group-hover:flex gap-1">
                          <button
                            onClick={(e) => { e.preventDefault(); startEdit(t) }}
                            className="p-1 text-gray-400 hover:text-blue-600 rounded"
                            title="Edit timeline"
                          >
                            ✎
                          </button>
                          <button
                            onClick={(e) => { e.preventDefault(); handleDelete(t.id, t.name) }}
                            className="p-1 text-gray-400 hover:text-red-600 rounded"
                            title="Delete timeline"
                          >
                            ✕
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null
            )
          )}
          {!loading && timelines.length === 0 && (
            <p className="text-sm text-gray-400 text-center mt-8">
              No timelines yet. Upload your first CSV.
            </p>
          )}
        </div>
      </div>

      {/* Edit Timeline Modal */}
      {editingTimeline && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Edit Timeline</h2>
              <button
                onClick={() => setEditingTimeline(null)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ✕
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Timeline Name</label>
                <input
                  type="text"
                  value={editValues.name}
                  onChange={e => setEditValues({ ...editValues, name: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  value={editValues.type}
                  onChange={e => setEditValues({ ...editValues, type: e.target.value })}
                  className={inputClass}
                >
                  <option>Campaign</option>
                  <option>Newsletter</option>
                  <option>Project</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Launch Date</label>
                <input
                  type="date"
                  value={editValues.launch_date}
                  onChange={e => setEditValues({ ...editValues, launch_date: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={() => setEditingTimeline(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                disabled={saving || !editValues.name || !editValues.launch_date}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}