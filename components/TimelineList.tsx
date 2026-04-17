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

  const filtered = timelines.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase())
  )

  const grouped = {
    Campaign: filtered.filter(t => t.type === 'Campaign'),
    Newsletter: filtered.filter(t => t.type === 'Newsletter'),
    Project: filtered.filter(t => t.type === 'Project'),
  }

  return (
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
                    <li key={t.id}>
                      <Link
                        href={`/timeline/${t.id}`}
                        className="block px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        <span className="font-medium">{t.name}</span>
                        <span className="block text-xs text-gray-400 mt-0.5">
                          Launch: {new Date(t.launch_date).toLocaleDateString()}
                        </span>
                      </Link>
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
  )
}