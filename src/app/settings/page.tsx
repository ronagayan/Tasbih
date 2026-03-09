'use client'

import { useAuth } from '@/components/AuthProvider'
import { createClient } from '@/lib/supabase/client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'

export default function SettingsPage() {
  const { user, profile, loading: authLoading } = useAuth()
  const [shiftReminders, setShiftReminders] = useState(true)
  const [lateAlerts, setLateAlerts] = useState(true)
  const [notificationsSupported, setNotificationsSupported] = useState(false)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const fetchPreferences = useCallback(async () => {
    if (!user) return
    const { data } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (data) {
      setShiftReminders(data.shift_reminders)
      setLateAlerts(data.late_alerts)
    }
  }, [user])

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
      return
    }
    if (user) fetchPreferences()

    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationsSupported(true)
      setNotificationPermission(Notification.permission)
    }
  }, [user, authLoading, router, fetchPreferences])

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) return
    const permission = await Notification.requestPermission()
    setNotificationPermission(permission)

    if (permission === 'granted' && 'serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
      }).catch(() => null)

      if (subscription && user) {
        await supabase
          .from('notification_preferences')
          .upsert({
            user_id: user.id,
            push_subscription: subscription.toJSON(),
            shift_reminders: shiftReminders,
            late_alerts: lateAlerts,
          })
      }
    }
  }

  const savePreferences = async () => {
    if (!user) return
    setSaving(true)
    setMessage('')

    const { error } = await supabase
      .from('notification_preferences')
      .upsert({
        user_id: user.id,
        shift_reminders: shiftReminders,
        late_alerts: lateAlerts,
      })

    if (error) {
      setMessage('Failed to save preferences')
    } else {
      setMessage('Preferences saved!')
    }
    setSaving(false)
    setTimeout(() => setMessage(''), 3000)
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      {/* Profile Info */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Profile</h2>
        <div className="space-y-3">
          <div>
            <p className="text-sm text-gray-500">Name</p>
            <p className="font-medium text-gray-900">{profile?.full_name}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Email</p>
            <p className="font-medium text-gray-900">{profile?.email}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Role</p>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {profile?.role}
            </span>
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Notifications</h2>

        {notificationsSupported ? (
          <div className="space-y-4">
            {notificationPermission !== 'granted' && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800 mb-2">
                  Enable push notifications to get shift reminders and alerts.
                </p>
                <button
                  onClick={requestNotificationPermission}
                  className="bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-yellow-700 transition-colors"
                >
                  Enable Notifications
                </button>
              </div>
            )}

            {notificationPermission === 'denied' && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-800">
                  Notifications are blocked. Please enable them in your browser settings.
                </p>
              </div>
            )}

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="font-medium text-gray-900">Shift Reminders</p>
                <p className="text-sm text-gray-500">Get reminders before your shift starts</p>
              </div>
              <input
                type="checkbox"
                checked={shiftReminders}
                onChange={(e) => setShiftReminders(e.target.checked)}
                className="h-5 w-5 text-blue-600 rounded focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="font-medium text-gray-900">Late Alerts</p>
                <p className="text-sm text-gray-500">
                  {profile?.role === 'employer'
                    ? 'Get alerted when workers are late'
                    : 'Get alerted if you forget to clock in'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={lateAlerts}
                onChange={(e) => setLateAlerts(e.target.checked)}
                className="h-5 w-5 text-blue-600 rounded focus:ring-blue-500"
              />
            </label>

            <button
              onClick={savePreferences}
              disabled={saving}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>

            {message && (
              <p className={`text-sm ${message.includes('Failed') ? 'text-red-600' : 'text-green-600'}`}>
                {message}
              </p>
            )}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">
            Push notifications are not supported in this browser.
          </p>
        )}
      </div>

      {/* Install PWA */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Install App</h2>
        <p className="text-sm text-gray-500 mb-4">
          Install ShiftTrack as an app on your device for quick access and offline support.
        </p>
        <p className="text-sm text-gray-400">
          On mobile: tap the share button and select &quot;Add to Home Screen&quot;.
          On desktop: look for the install icon in your browser&apos;s address bar.
        </p>
      </div>
    </div>
  )
}
