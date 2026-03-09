'use client'

import { useAuth } from '@/components/AuthProvider'
import { createClient } from '@/lib/supabase/client'
import { Profile, Shift, ShiftEdit } from '@/types'
import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import {
  formatDate,
  formatTime,
  formatDateTime,
  formatDuration,
  calculateShiftDuration,
  calculateSummary,
  exportToCSV,
} from '@/lib/utils'

export default function WorkerDetailPage() {
  const { profile, loading: authLoading } = useAuth()
  const [worker, setWorker] = useState<Profile | null>(null)
  const [shifts, setShifts] = useState<Shift[]>([])
  const [editHistory, setEditHistory] = useState<ShiftEdit[]>([])
  const [loading, setLoading] = useState(true)
  const [editingShift, setEditingShift] = useState<Shift | null>(null)
  const [editForm, setEditForm] = useState({
    clock_in: '',
    clock_out: '',
    break_minutes: 0,
    notes: '',
    reason: '',
  })
  const [showHistory, setShowHistory] = useState(false)
  const router = useRouter()
  const params = useParams()
  const workerId = params.id as string
  const supabase = createClient()

  const fetchData = useCallback(async () => {
    // Fetch worker profile
    const { data: workerData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', workerId)
      .single()

    if (workerData) setWorker(workerData)

    // Fetch shifts
    const { data: shiftsData } = await supabase
      .from('shifts')
      .select('*')
      .eq('worker_id', workerId)
      .order('clock_in', { ascending: false })

    if (shiftsData) setShifts(shiftsData)

    // Fetch edit history
    const { data: editsData } = await supabase
      .from('shift_edits')
      .select('*, editor:edited_by(full_name, email)')
      .order('created_at', { ascending: false })

    if (editsData) {
      const workerEdits = editsData.filter((e: ShiftEdit) =>
        shiftsData?.some((s: Shift) => s.id === e.shift_id)
      )
      setEditHistory(workerEdits)
    }

    setLoading(false)
  }, [workerId])

  useEffect(() => {
    if (!authLoading && profile?.role !== 'employer') {
      router.push('/dashboard')
      return
    }
    if (profile?.role === 'employer') fetchData()
  }, [profile, authLoading, router, fetchData])

  const startEditing = (shift: Shift) => {
    setEditingShift(shift)
    setEditForm({
      clock_in: shift.clock_in.slice(0, 16),
      clock_out: shift.clock_out ? shift.clock_out.slice(0, 16) : '',
      break_minutes: shift.break_minutes || 0,
      notes: shift.notes || '',
      reason: '',
    })
  }

  const saveEdit = async () => {
    if (!editingShift || !profile || !editForm.reason.trim()) return

    const changes: { field: string; old_val: string | null; new_val: string }[] = []
    const updates: Record<string, string | number> = { updated_at: new Date().toISOString(), status: 'edited' }

    const newClockIn = new Date(editForm.clock_in).toISOString()
    if (newClockIn !== editingShift.clock_in) {
      changes.push({ field: 'clock_in', old_val: editingShift.clock_in, new_val: newClockIn })
      updates.clock_in = newClockIn
    }

    if (editForm.clock_out) {
      const newClockOut = new Date(editForm.clock_out).toISOString()
      if (newClockOut !== editingShift.clock_out) {
        changes.push({ field: 'clock_out', old_val: editingShift.clock_out, new_val: newClockOut })
        updates.clock_out = newClockOut
        updates.status = 'edited'
      }
    }

    if (editForm.break_minutes !== editingShift.break_minutes) {
      changes.push({
        field: 'break_minutes',
        old_val: String(editingShift.break_minutes),
        new_val: String(editForm.break_minutes),
      })
      updates.break_minutes = editForm.break_minutes
    }

    if (editForm.notes !== (editingShift.notes || '')) {
      changes.push({ field: 'notes', old_val: editingShift.notes, new_val: editForm.notes })
      updates.notes = editForm.notes
    }

    if (changes.length === 0) {
      setEditingShift(null)
      return
    }

    // Update shift
    await supabase.from('shifts').update(updates).eq('id', editingShift.id)

    // Record edit history
    for (const change of changes) {
      await supabase.from('shift_edits').insert({
        shift_id: editingShift.id,
        edited_by: profile.id,
        field_changed: change.field,
        old_value: change.old_val,
        new_value: change.new_val,
        reason: editForm.reason,
      })
    }

    setEditingShift(null)
    fetchData()
  }

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!worker) {
    return <p className="text-center text-gray-500 py-12">Worker not found</p>
  }

  const summary = calculateSummary(shifts)

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <button onClick={() => router.push('/admin')} className="text-sm text-blue-600 hover:underline mb-2 block">
            &larr; Back to Workers
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{worker.full_name}</h1>
          <p className="text-gray-500">{worker.email}</p>
        </div>
        <button
          onClick={() => exportToCSV(shifts, worker.full_name)}
          className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          Export CSV
        </button>
      </div>

      {/* Summary */}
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

      {/* Tabs */}
      <div className="flex gap-4 border-b border-gray-200">
        <button
          onClick={() => setShowHistory(false)}
          className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
            !showHistory ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Shifts ({shifts.length})
        </button>
        <button
          onClick={() => setShowHistory(true)}
          className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
            showHistory ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Edit History ({editHistory.length})
        </button>
      </div>

      {/* Shifts List */}
      {!showHistory && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="divide-y divide-gray-200">
            {shifts.length === 0 ? (
              <p className="p-6 text-gray-500 text-center">No shifts recorded</p>
            ) : (
              shifts.map((shift) => (
                <div key={shift.id} className="p-4">
                  {editingShift?.id === shift.id ? (
                    /* Edit Form */
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Clock In</label>
                          <input
                            type="datetime-local"
                            value={editForm.clock_in}
                            onChange={(e) => setEditForm({ ...editForm, clock_in: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Clock Out</label>
                          <input
                            type="datetime-local"
                            value={editForm.clock_out}
                            onChange={(e) => setEditForm({ ...editForm, clock_out: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Break (minutes)</label>
                          <input
                            type="number"
                            min="0"
                            value={editForm.break_minutes}
                            onChange={(e) => setEditForm({ ...editForm, break_minutes: parseInt(e.target.value) || 0 })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                          <input
                            type="text"
                            value={editForm.notes}
                            onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                            placeholder="Optional notes"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Reason for edit <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={editForm.reason}
                          onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                          placeholder="Why is this shift being edited?"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={saveEdit}
                          disabled={!editForm.reason.trim()}
                          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
                        >
                          Save Changes
                        </button>
                        <button
                          onClick={() => setEditingShift(null)}
                          className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Display */
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">{formatDate(shift.clock_in)}</p>
                        <p className="text-sm text-gray-500">
                          {formatTime(shift.clock_in)} - {shift.clock_out ? formatTime(shift.clock_out) : 'Active'}
                          {shift.break_minutes > 0 && ` (${shift.break_minutes}m break)`}
                        </p>
                        {shift.notes && <p className="text-xs text-gray-400 mt-1">{shift.notes}</p>}
                      </div>
                      <div className="flex items-center gap-3">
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
                        <button
                          onClick={() => startEditing(shift)}
                          className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Edit History */}
      {showHistory && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="divide-y divide-gray-200">
            {editHistory.length === 0 ? (
              <p className="p-6 text-gray-500 text-center">No edits have been made</p>
            ) : (
              editHistory.map((edit) => (
                <div key={edit.id} className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-gray-900">
                        {edit.field_changed.replace('_', ' ')} changed
                      </p>
                      <div className="text-sm text-gray-500 mt-1">
                        <span className="line-through text-red-400">
                          {edit.field_changed.includes('clock')
                            ? edit.old_value ? formatDateTime(edit.old_value) : 'None'
                            : edit.old_value || 'None'}
                        </span>
                        {' → '}
                        <span className="text-green-600">
                          {edit.field_changed.includes('clock')
                            ? edit.new_value ? formatDateTime(edit.new_value) : 'None'
                            : edit.new_value || 'None'}
                        </span>
                      </div>
                      {edit.reason && (
                        <p className="text-xs text-gray-400 mt-1">Reason: {edit.reason}</p>
                      )}
                    </div>
                    <p className="text-xs text-gray-400">{formatDateTime(edit.created_at)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
