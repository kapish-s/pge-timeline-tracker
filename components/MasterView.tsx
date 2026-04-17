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
  timeline_id: string
  timelines: {
    name: string
    type: string
  }
}

type DateFilter = 'today' | 'week' | 'all'
type TypeFilter = 'all' | 'Campaign' | 'Newsletter' | 'Project'

export default function MasterView() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')

  useEffect(() => {
    fetchTasks()
  }, [])

  const fetchTasks = async () => {
    const { data } = await supabase
      .from('tasks')
      .select('*, timelines(name, type)')
      .order('date', { ascending: true })
    setTasks(data || [])
    setLoading(false)
  }

  const toggleComplete = async (id: string, current: boolean) => {
    await supabase.from('tasks').update({ is_complete: !current }).eq('id', id)
    setTasks(tasks.map(t => t.id === id ? { ...t, is_complete: !current } : t))
  }

  const today = new Date().toISOString().split('T')[0]
  const weekEnd = new Date()
  weekEnd.setDate(weekEnd.getDate() + 7)
  const weekEndStr = weekEnd.toISOString().split('T')[0]

  const filtered = tasks.filter(t => {
    if (typeFilter !== 'all' && t.timelines?.type !== typeFilter) return false
    if (dateFilter === 'today' && t.date !== today) return false
    if (dateFilter === 'week' && (t.date < today || t.date > weekEndStr)) return false
    return true
  })

  const getEffectiveTime = (time: string | null) => time || '17:00'

  const sorted = [...filtered].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date)
    return getEffectiveTime(a.time).localeCompare(getEffectiveTime(b.time))
  })

  const isToday = (date: string) => date === today
  const isPastDue = (task: Task) => task.date < today && !task.is_complete

  const formatTime = (time: string | null) => {
    if (!time) return 'EOD'
    const [h, m] = time.split(':')
    const hour = parseInt(h)
    return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`
  }

  return (
    <div className="flex-1 p-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Master Timeline</h2>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap">
          <div className="flex rounded-lg border border-gray-300 overflow-hidden">
            {(['all', 'today', 'week'] as DateFilter[]).map(f => (
              <button
                key={f}
                onClick={() => setDateFilter(f)}
                className={`px-3 py-1.5 text-sm capitalize transition-colors ${
                  dateFilter === f
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {f === 'all' ? 'All Dates' : f === 'today' ? 'Today' : 'This Week'}
              </button>
            ))}
          </div>

          <div className="flex rounded-lg border border-gray-300 overflow-hidden">
            {(['all', 'Campaign', 'Newsletter', 'Project'] as TypeFilter[]).map(f => (
              <button
                key={f}
                onClick={() => setTypeFilter(f)}
                className={`px-3 py-1.5 text-sm transition-colors ${
                  typeFilter === f
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {f === 'all' ? 'All Types' : f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading tasks...</p>
      ) : sorted.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg">No tasks found</p>
          <p className="text-sm mt-1">Upload a timeline CSV to get started</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-500 w-8"></th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Timeline</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Day</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Time</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Task</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Owner</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(task => (
                <tr
                  key={task.id}
                  className={`border-b border-gray-100 transition-colors ${
                    task.is_complete
                      ? 'bg-gray-50 opacity-50'
                      : isToday(task.date)
                      ? 'bg-blue-50'
                      : isPastDue(task)
                      ? 'bg-gray-50'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={task.is_complete}
                      onChange={() => toggleComplete(task.id, task.is_complete)}
                      className="rounded"
                    />
                  </td>
                  <td className={`px-4 py-3 font-medium ${task.is_complete ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                    {task.timelines?.name}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                      task.timelines?.type === 'Campaign' ? 'bg-purple-100 text-purple-700' :
                      task.timelines?.type === 'Newsletter' ? 'bg-green-100 text-green-700' :
                      'bg-orange-100 text-orange-700'
                    }`}>
                      {task.timelines?.type}
                    </span>
                  </td>
                  <td className={`px-4 py-3 ${task.is_complete ? 'line-through text-gray-400' : isPastDue(task) ? 'text-gray-400' : 'text-gray-600'}`}>
                    {task.day}
                  </td>
                  <td className={`px-4 py-3 ${task.is_complete ? 'line-through text-gray-400' : isPastDue(task) ? 'text-gray-400' : isToday(task.date) ? 'font-semibold text-blue-700' : 'text-gray-600'}`}>
                    {new Date(task.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td className={`px-4 py-3 ${task.is_complete ? 'line-through text-gray-400' : 'text-gray-600'}`}>
                    {formatTime(task.time)}
                  </td>
                  <td className={`px-4 py-3 ${task.is_complete ? 'line-through text-gray-400' : isPastDue(task) ? 'text-gray-400' : 'text-gray-900'}`}>
                    {task.task_name}
                  </td>
                  <td className={`px-4 py-3 ${task.is_complete ? 'text-gray-400' : 'text-gray-500'}`}>
                    {task.owner || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}