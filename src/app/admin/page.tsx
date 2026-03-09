'use client'

import { useAuth } from '@/components/AuthProvider'
import { createClient } from '@/lib/supabase/client'
import { Profile, Shift } from '@/types'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { calculateSummary, formatDuration } from '@/lib/utils'
import Link from 'next/link'

export default function AdminPage() {
  const { user, profile, loading: authLoading } = useAuth()
  const [workers, setWorkers] = useState<(Profile & { shifts: Shift[]; activeShift?: Shift })[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  const fetchWorkers = useCallback(async () => {
    if (!user) return

    // Fetch all worker profiles
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'worker')
      .order('full_name')

    if (!profiles) {
      setLoading(false)
      return
    }

    // Fetch all shifts
    const { data: allShifts } = await supabase
      .from('shifts')
      .select('*')
      .order('clock_in', { ascending: false })

    const workersWithShifts = profiles.map((p) => {
      const workerShifts = (allShifts || []).filter((s: Shift) => s.worker_id === p.id)
      const activeShift = workerShifts.find((s: Shift) => s.status === 'active')
      return { ...p, shifts: workerShifts, activeShift }
    })

    setWorkers(workersWithShifts)
    setLoading(false)
  }, [user])

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
      return
    }
    if (profile && profile.role !== 'employer') {
      router.push('/dashboard')
      return
    }
    if (user && profile?.role === 'employer') fetchWorkers()
  }, [user, profile, authLoading, router, fetchWorkers])

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Workers Overview</h1>
        <Link
          href="/reports"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          View Reports
        </Link>
      </div>

      {/* Worker Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {workers.length === 0 ? (
          <p className="text-gray-500 col-span-full text-center py-12">No workers registered yet</p>
        ) : (
          workers.map((worker) => {
            const summary = calculateSummary(worker.shifts)
            return (
              <Link
                key={worker.id}
                href={`/admin/worker/${worker.id}`}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">{worker.full_name}</h3>
                  {worker.activeShift ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Clocked In
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                      Off
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mb-3">{worker.email}</p>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="text-xs text-gray-400">Shifts</p>
                    <p className="font-semibold text-gray-900">{summary.totalShifts}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Hours</p>
                    <p className="font-semibold text-gray-900">{summary.totalHours}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Avg</p>
                    <p className="font-semibold text-gray-900">{formatDuration(Math.round(summary.averageHoursPerShift * 60))}</p>
                  </div>
                </div>
              </Link>
            )
          })
        )}
      </div>
    </div>
  )
}
