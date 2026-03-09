export interface Profile {
  id: string
  email: string
  full_name: string
  role: 'worker' | 'employer'
  created_at: string
  updated_at: string
}

export interface Shift {
  id: string
  worker_id: string
  clock_in: string
  clock_out: string | null
  status: 'active' | 'completed' | 'edited'
  notes: string | null
  break_minutes: number
  created_at: string
  updated_at: string
  // Joined fields
  worker?: Profile
}

export interface ShiftEdit {
  id: string
  shift_id: string
  edited_by: string
  field_changed: string
  old_value: string | null
  new_value: string | null
  reason: string | null
  created_at: string
  // Joined fields
  editor?: Profile
}

export interface NotificationPreference {
  id: string
  user_id: string
  shift_reminders: boolean
  late_alerts: boolean
  push_subscription: PushSubscriptionJSON | null
  created_at: string
  updated_at: string
}

export interface ShiftSummary {
  totalShifts: number
  totalHours: number
  averageHoursPerShift: number
  totalBreakMinutes: number
}
