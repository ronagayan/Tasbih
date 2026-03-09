import { differenceInMinutes, format, parseISO } from 'date-fns'
import { Shift, ShiftSummary } from '@/types'

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours === 0) return `${mins}m`
  if (mins === 0) return `${hours}h`
  return `${hours}h ${mins}m`
}

export function calculateShiftDuration(shift: Shift): number {
  if (!shift.clock_out) return 0
  const minutes = differenceInMinutes(
    parseISO(shift.clock_out),
    parseISO(shift.clock_in)
  )
  return Math.max(0, minutes - (shift.break_minutes || 0))
}

export function calculateSummary(shifts: Shift[]): ShiftSummary {
  const completedShifts = shifts.filter((s) => s.clock_out)
  const totalMinutes = completedShifts.reduce(
    (acc, shift) => acc + calculateShiftDuration(shift),
    0
  )
  const totalBreakMinutes = completedShifts.reduce(
    (acc, shift) => acc + (shift.break_minutes || 0),
    0
  )

  return {
    totalShifts: completedShifts.length,
    totalHours: Math.round((totalMinutes / 60) * 100) / 100,
    averageHoursPerShift:
      completedShifts.length > 0
        ? Math.round((totalMinutes / 60 / completedShifts.length) * 100) / 100
        : 0,
    totalBreakMinutes,
  }
}

export function formatDate(date: string): string {
  return format(parseISO(date), 'MMM d, yyyy')
}

export function formatTime(date: string): string {
  return format(parseISO(date), 'h:mm a')
}

export function formatDateTime(date: string): string {
  return format(parseISO(date), 'MMM d, yyyy h:mm a')
}

export function exportToCSV(shifts: Shift[], workerName?: string): void {
  const headers = ['Date', 'Clock In', 'Clock Out', 'Break (min)', 'Duration', 'Status', 'Notes']
  if (!workerName) headers.unshift('Worker')

  const rows = shifts.map((shift) => {
    const row = [
      formatDate(shift.clock_in),
      formatTime(shift.clock_in),
      shift.clock_out ? formatTime(shift.clock_out) : 'Active',
      String(shift.break_minutes || 0),
      shift.clock_out ? formatDuration(calculateShiftDuration(shift)) : '-',
      shift.status,
      shift.notes || '',
    ]
    if (!workerName) row.unshift(shift.worker?.full_name || 'Unknown')
    return row
  })

  const csvContent = [headers, ...rows]
    .map((row) => row.map((cell) => `"${cell}"`).join(','))
    .join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `shifts-${workerName || 'all'}-${format(new Date(), 'yyyy-MM-dd')}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}
