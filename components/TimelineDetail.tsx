'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

interface Task {
  id: string
  day: string
  date: string
  time: string | null
  task_name: string
  owner: string | null
  is_complete: boolean
}

interface Timeline {
  id: string
  name: string
  type: string
  launch_date: string
}

interface Props {
  timelineId: string
}

export default function TimelineDetail({ timelineId }: Props) {
  const [timeline, setTimeline] = useState<Timeline | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<Partial<Task>>({})
  const [showAddRow, setShowAddRow] = useState(false)
  const [newTask, setNewTask] = useState({ day: '', date: '', time: '', task_name: '', owner: '' })

  useEffect(() => {
    fetchData()
  }, [timelineId])

  const fetchData = async () => {
    const [{ data: tl }, { data: ts }] = await Promise.all([
      supabase.from('timelines').select('*').eq('id', timelineId).single(),
      supabase.from('tasks').select('*').eq('timeline_id', timelineId).order('date').order('time', { nullsFirst: false })
    ])
    setTimeline(tl)
    setTasks(ts || [])
    setLoading(false)
  }

  const toggleComplete = async (id: string, current: boolean) => {
    await supabase.from('tasks').update({ is_complete: !current }).eq('id', id)
    setTasks(tasks.map(t => t.id === id ? { ...t, is_complete: !current } : t))
  }

  const startEdit = (task: Task) => {
    setEditingId(task.id)
    setEditValues({ ...task })
  }

  const saveEdit = async (id: string) => {
    await supabase.from('tasks').update({
      day: editValues.day,
      date: editValues.date,
      time: editValues.time || null,
      task_name: editValues.task_name,
      owner: editValues.owner || null,
    }).eq('id', id)
    setTasks(tasks.map(t => t.id === id ? { ...t, ...editValues } : t))
    setEditingId(null)
  }

  const deleteTask = async (id: string) => {
    if (!confirm('Delete this task?')) return
    await supabase.from('tasks').delete().eq('id', id)
    setTasks(tasks.filter(t => t.id !== id))
  }

  const addTask = async () => {
    if (!newTask.day || !newTask.date || !newTask.task_name) return
    const { data } = await supabase.from('tasks').insert({
      timeline_id: timelineId,
      day: newTask.day,
      date: newTask.date,
      time: newTask.time || null,
      task_name: newTask.task_name,
      owner: newTask.owner || null,
      is_complete: false,
    }).select().single()
    if (data) setTasks([...tasks, data])
    setNewTask({ day: '', date: '', time: '', task_name: '', owner: '' })
    setShowAddRow(false)
  }

  const completed = tasks.filter(t => t.is_complete).length
  const total = tasks.length
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0

  const formatTime = (time: string | null) => {
    if (!time) return 'EOD'
    const [h, m] = time.split(':')
    const hour = parseInt(h)
    return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`
  }

  const inputClass = "border border-gray-300 rounded px-2 py-1 text-sm w-full focus:outline-none focus:ring-1 focus:ring-blue-500"

  if (loading) return <div className="p-8 text-gray-400">Loading...</div>
  if (!timeline) return <div className="p-8 text-gray-400">Timeline not found.</div>

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between">
          <div>
            <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium mb-2 ${
              timeline.type === 'Campaign' ? 'bg-purple-100 text-purple-700' :
              timeline.type === 'Newsletter' ? 'bg-green-100 text-green-700' :
              'bg-orange-100 text-orange-700'
            }`}>
              {timeline.type}
            </span>
            <h2 className="text-2xl font-bold text-gray-900">{timeline.name}</h2>
            <p className="text-sm text-gray-500 mt-1">
              Launch date: <span className="font-medium text-gray-700">
                {new Date(timeline.launch_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </span>
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-gray-500">Progress</span>
            <span className="text-sm font-medium text-gray-700">{completed}/{total} tasks done</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tasks table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left px-4 py-3 font-medium text-gray-500 w-8"></th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Day</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Date</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Time</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Task</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Owner</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500 w-24"></th>
            </tr>
          </thead>
          <tbody>
            {tasks.map(task => (
              <tr key={task.id} className={`border-b border-gray-100 ${task.is_complete ? 'opacity-50 bg-gray-50' : 'hover:bg-gray-50'}`}>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={task.is_complete}
                    onChange={() => toggleComplete(task.id, task.is_complete)}
                    className="rounded"
                  />
                </td>
                {editingId === task.id ? (
                  <>
                    <td className="px-2 py-2"><input className={inputClass} value={editValues.day || ''} onChange={e => setEditValues({ ...editValues, day: e.target.value })} /></td>
                    <td className="px-2 py-2"><input className={inputClass} type="date" value={editValues.date || ''} onChange={e => setEditValues({ ...editValues, date: e.target.value })} /></td>
                    <td className="px-2 py-2"><input className={inputClass} type="time" value={editValues.time || ''} onChange={e => setEditValues({ ...editValues, time: e.target.value })} /></td>
                    <td className="px-2 py-2"><input className={inputClass} value={editValues.task_name || ''} onChange={e => setEditValues({ ...editValues, task_name: e.target.value })} /></td>
                    <td className="px-2 py-2"><input className={inputClass} value={editValues.owner || ''} onChange={e => setEditValues({ ...editValues, owner: e.target.value })} /></td>
                    <td className="px-2 py-2 flex gap-1">
                      <button onClick={() => saveEdit(task.id)} className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700">Save</button>
                      <button onClick={() => setEditingId(null)} className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs hover:bg-gray-200">Cancel</button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className={`px-4 py-3 text-gray-600 ${task.is_complete ? 'line-through' : ''}`}>{task.day}</td>
                    <td className={`px-4 py-3 text-gray-600 ${task.is_complete ? 'line-through' : ''}`}>
                      {new Date(task.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className={`px-4 py-3 text-gray-600 ${task.is_complete ? 'line-through' : ''}`}>{formatTime(task.time)}</td>
                    <td className={`px-4 py-3 font-medium ${task.is_complete ? 'line-through text-gray-400' : 'text-gray-900'}`}>{task.task_name}</td>
                    <td className={`px-4 py-3 text-gray-500 ${task.is_complete ? 'line-through' : ''}`}>{task.owner || '—'}</td>
                    <td className="px-4 py-3 flex gap-2">
                      <button onClick={() => startEdit(task)} className="text-xs text-blue-600 hover:text-blue-800">Edit</button>
                      <button onClick={() => deleteTask(task.id)} className="text-xs text-red-500 hover:text-red-700">Delete</button>
                    </td>
                  </>
                )}
              </tr>
            ))}

            {/* Add new task row */}
            {showAddRow && (
              <tr className="border-b border-gray-100 bg-blue-50">
                <td className="px-4 py-2"></td>
                <td className="px-2 py-2"><input className={inputClass} placeholder="Mon" value={newTask.day} onChange={e => setNewTask({ ...newTask, day: e.target.value })} /></td>
                <td className="px-2 py-2"><input className={inputClass} type="date" value={newTask.date} onChange={e => setNewTask({ ...newTask, date: e.target.value })} /></td>
                <td className="px-2 py-2"><input className={inputClass} type="time" value={newTask.time} onChange={e => setNewTask({ ...newTask, time: e.target.value })} /></td>
                <td className="px-2 py-2"><input className={inputClass} placeholder="Task description" value={newTask.task_name} onChange={e => setNewTask({ ...newTask, task_name: e.target.value })} /></td>
                <td className="px-2 py-2"><input className={inputClass} placeholder="Owner" value={newTask.owner} onChange={e => setNewTask({ ...newTask, owner: e.target.value })} /></td>
                <td className="px-2 py-2 flex gap-1">
                  <button onClick={addTask} className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700">Add</button>
                  <button onClick={() => setShowAddRow(false)} className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs hover:bg-gray-200">Cancel</button>
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="px-4 py-3 border-t border-gray-100">
          <button
            onClick={() => setShowAddRow(true)}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            + Add task
          </button>
        </div>
      </div>
    </div>
  )
}