'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter, useParams } from 'next/navigation'
import TimelineList from '@/components/TimelineList'
import TimelineDetail from '@/components/TimelineDetail'
import UploadCSV from '@/components/UploadCSV'

export default function TimelinePage() {
    const router = useRouter()
    const params = useParams()
    const id = params.id as string
    const [loading, setLoading] = useState(true)
    const [showUpload, setShowUpload] = useState(false)
    const [refreshKey, setRefreshKey] = useState(0)

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (!session) router.push('/')
            else setLoading(false)
        })
    }, [router])

    const handleSignOut = async () => {
        await supabase.auth.signOut()
        router.push('/')
    }

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center">
            <p className="text-gray-500">Loading...</p>
        </div>
    )

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.push('/dashboard')}
                        className="text-sm text-gray-500 hover:text-gray-700"
                    >
                        ← Back to Master View
                    </button>
                    <h1 className="text-lg font-semibold text-gray-900">PGE Timeline Tracker</h1>
                </div>
                <button onClick={handleSignOut} className="text-sm text-gray-500 hover:text-gray-700">
                    Sign out
                </button>
            </header>

            <div className="flex flex-1 overflow-hidden">
                <TimelineList
                    key={refreshKey}
                    onUploadClick={() => setShowUpload(true)}
                />
                <TimelineDetail timelineId={id} />
            </div>

            {showUpload && (
                <UploadCSV
                    onClose={() => setShowUpload(false)}
                    onSuccess={() => setRefreshKey(k => k + 1)}
                />
            )}
        </div>
    )
}