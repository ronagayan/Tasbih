'use client'

import { useAuth } from '@/components/AuthProvider'
import { createClient } from '@/lib/supabase/client'
import { Profile, Shift } from '@/types'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  calculateSummary,
  formatDuration,
  exportToCSV,
  calculateShiftDuration,
} from '@/lib/utils'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts'
import { format, parseISO, startOfWeek, endOfWeek, eachDayOfInterval, subWeeks } from 'date-fns'

const COLORS = ['#2563eb', '#16a34a', '#ea580c', '#9333ea', '#e11d48', '#0891b2']

export default function ReportsPage() {
  const { profile, loading: authLoading } = useAuth()
  const [workers, setWorkers] = useState<Profile[]>([])
  const [shifts, setShifts] = useState<Shift[]>([])
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState<'week' | 'month' | 'all'>('week')
  const router = useRouter()
  const supabase = createClient()

  const fetchData = useCallback(async () => {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'worker')
      .order('full_name')

    const { data: allShifts } = await supabase
      .from('shifts')
      .select('*, worker:worker_id(full_name, email)')
      .order('clock_in', { ascending: false })

    if (profiles) setWorkers(profiles)
    if (allShifts) setShifts(allShifts)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!authLoading && profile?.role !== 'employer') {
      router.push('/dashboard')
      return
    }
    if (profile?.role === 'employer') fetchData()
  }, [profile, authLoading, router, fetchData])

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Filter shifts by date range
  const now = new Date()
  const filteredShifts = shifts.filter((s) => {
    if (dateRange === 'all') return true
    const shiftDate = parseISO(s.clock_in)
    if (dateRange === 'week') {
      const weekStart = startOfWeek(now)
      return shiftDate >= weekStart
    }
    // month
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    return shiftDate >= monthStart
  })

  const overallSummary = calculateSummary(filteredShifts)

  // Hours per worker chart data
  const hoursPerWorker = workers.map((w) => {
    const workerShifts = filteredShifts.filter((s) => s.worker_id === w.id)
    const summary = calculateSummary(workerShifts)
    return { name: w.full_name, hours: summary.totalHours, shifts: summary.totalShifts }
  }).filter((d) => d.hours > 0 || d.shifts > 0)

  // Daily hours over past 4 weeks
  const fourWeeksAgo = subWeeks(now, 4)
  const dailyData = eachDayOfInterval({ start: fourWeeksAgo, end: now }).map((day) => {
    const dayStr = format(day, 'yyyy-MM-dd')
    const dayShifts = shifts.filter((s) => format(parseISO(s.clock_in), 'yyyy-MM-dd') === dayStr)
    const totalMinutes = dayShifts.reduce((acc, s) => acc + calculateShiftDuration(s), 0)
    return { date: format(day, 'MMM d'), hours: Math.round((totalMinutes / 60) * 100) / 100 }
  })

  // Status distribution
  const statusData = [
    { name: 'Completed', value: filteredShifts.filter((s) => s.status === 'completed').length },
    { name: 'Active', value: filteredShifts.filter((s) => s.status === 'active').length },
    { name: 'Edited', value: filteredShifts.filter((s) => s.status === 'edited').length },
  ].filter((d) => d.value > 0)

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
        <div className="flex gap-2">
          <div className="flex bg-white rounded-lg border border-gray-200 overflow-hidden">
            {(['week', 'month', 'all'] as const).map((range) => (
              <button
                key={range}
                onClick={() => setDateRange(range)}
                className={`px-4 py-2 text-sm font-medium ${
                  dateRange === range
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {range === 'week' ? 'This Week' : range === 'month' ? 'This Month' : 'All Time'}
              </button>
            ))}
          </div>
          <button
            onClick={() => exportToCSV(filteredShifts)}
            className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Total Shifts</p>
          <p className="text-2xl font-bold text-gray-900">{overallSummary.totalShifts}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Total Hours</p>
          <p className="text-2xl font-bold text-gray-900">{overallSummary.totalHours}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Active Workers</p>
          <p className="text-2xl font-bold text-gray-900">
            {new Set(filteredShifts.map((s) => s.worker_id)).size}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Avg Hours/Shift</p>
          <p className="text-2xl font-bold text-gray-900">{overallSummary.averageHoursPerShift}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hours per Worker */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Hours by Worker</h3>
          {hoursPerWorker.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={hoursPerWorker}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="hours" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-12">No data for this period</p>
          )}
        </div>

        {/* Shift Status Distribution */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Shift Status</h3>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {statusData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-12">No data for this period</p>
          )}
        </div>

        {/* Daily Hours Trend */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Daily Hours (Last 4 Weeks)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} interval={3} />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="hours" stroke="#2563eb" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
