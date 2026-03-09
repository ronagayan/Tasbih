'use client'

import { useAuth } from '@/components/AuthProvider'
import { createClient } from '@/lib/supabase/client'
import { Shift } from '@/types'
import { useEffect, useState, useCallback } from 'react'
import { formatDate, formatTime, formatDuration, calculateShiftDuration, calculateSummary } from '@/lib/utils'
import { useRouter } from 'next/navigation'

export default function DashboardPage() {
  const { user, profile, loading: authLoading } = useAuth()
  const [shifts, setShifts] = useState<Shift[]>([])
  const [activeShift, setActiveShift] = useState<Shift | null>(null)
  const [loading, setLoading] = useState(true)
  const [clockingIn, setClockingIn] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const fetchShifts = useCallback(async () => {
    if (!user) return
    const { data } = await supabase
      .from('shifts')
      .select('*')
      .eq('worker_id', user.id)
      .order('clock_in', { ascending: false })
      .limit(50)

    if (data) {
      setShifts(data)
      const active = data.find((s: Shift) => s.status === 'active')
      setActiveShift(active || null)
    }
    setLoading(false)
  }, [user])

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
      return
    }
    if (user) fetchShifts()
  }, [user, authLoading, router, fetchShifts])

  // Redirect employers to admin
  useEffect(() => {
    if (profile?.role === 'employer') {
      router.push('/admin')
    }
  }, [profile, router])

  const handleClockIn = async () => {
    if (!user) return
    setClockingIn(true)
    const { error } = await supabase.from('shifts').insert({
      worker_id: user.id,
      clock_in: new Date().toISOString(),
      status: 'active',
    })
    if (!error) await fetchShifts()
    setClockingIn(false)
  }

  const handleClockOut = async () => {
    if (!activeShift) return
    setClockingIn(true)
    const { error } = await supabase
      .from('shifts')
      .update({
        clock_out: new Date().toISOString(),
        status: 'completed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', activeShift.id)
    if (!error) await fetchShifts()
    setClockingIn(false)
  }

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const summary = calculateSummary(shifts)

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome, {profile?.full_name}
        </h1>
      </div>

      {/* Clock In/Out Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
        {activeShift ? (
          <div>
            <p className="text-sm text-gray-500 mb-2">Currently clocked in since</p>
            <p className="text-2xl font-bold text-green-600 mb-1">
              {formatTime(activeShift.clock_in)}
            </p>
            <p className="text-sm text-gray-500 mb-6">
              {formatDate(activeShift.clock_in)}
            </p>
            <button
              onClick={handleClockOut}
              disabled={clockingIn}
              className="bg-red-600 text-white px-12 py-4 rounded-xl text-lg font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors"
            >
              {clockingIn ? 'Clocking out...' : 'Clock Out'}
            </button>
          </div>
        ) : (
          <div>
            <p className="text-sm text-gray-500 mb-4">You are not clocked in</p>
            <button
              onClick={handleClockIn}
              disabled={clockingIn}
              className="bg-green-600 text-white px-12 py-4 rounded-xl text-lg font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {clockingIn ? 'Clocking in...' : 'Clock In'}
            </button>
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Total Shifts</p>
          <p className="text-2xl font-bold text-gray-900">{summary.totalShifts}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Total Hours</p>
          <p className="text-2xl font-bold text-gray-900">{summary.totalHours}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Avg Hours/Shift</p>
          <p className="text-2xl font-bold text-gray-900">{summary.averageHoursPerShift}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Total Breaks</p>
          <p className="text-2xl font-bold text-gray-900">{formatDuration(summary.totalBreakMinutes)}</p>
        </div>
      </div>

      {/* Recent Shifts */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Shifts</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {shifts.length === 0 ? (
            <p className="p-6 text-gray-500 text-center">No shifts recorded yet</p>
          ) : (
            shifts.slice(0, 20).map((shift) => (
              <div key={shift.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">{formatDate(shift.clock_in)}</p>
                  <p className="text-sm text-gray-500">
                    {formatTime(shift.clock_in)} - {shift.clock_out ? formatTime(shift.clock_out) : 'Active'}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      shift.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : shift.status === 'edited'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {shift.status}
                  </span>
                  {shift.clock_out && (
                    <p className="text-sm text-gray-500 mt-1">
                      {formatDuration(calculateShiftDuration(shift))}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
