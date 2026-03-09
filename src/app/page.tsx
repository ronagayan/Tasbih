'use client'

import { useAuth } from '@/components/AuthProvider'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'

export default function Home() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard')
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center">
      <h1 className="text-5xl font-bold text-gray-900 mb-4">ShiftTrack</h1>
      <p className="text-xl text-gray-600 mb-8 max-w-md">
        Simple shift tracking for workers and employers. Clock in, clock out, and manage everything in one place.
      </p>
      <div className="flex gap-4">
        <Link
          href="/login"
          className="bg-blue-600 text-white px-8 py-3 rounded-lg text-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Sign In
        </Link>
        <Link
          href="/register"
          className="bg-white text-blue-600 border-2 border-blue-600 px-8 py-3 rounded-lg text-lg font-medium hover:bg-blue-50 transition-colors"
        >
          Register
        </Link>
      </div>
      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl">
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <div className="text-3xl mb-3">&#128336;</div>
          <h3 className="font-semibold text-lg mb-2">Clock In/Out</h3>
          <p className="text-gray-500 text-sm">One-tap shift tracking with automatic time recording</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <div className="text-3xl mb-3">&#128202;</div>
          <h3 className="font-semibold text-lg mb-2">Reports</h3>
          <p className="text-gray-500 text-sm">Detailed analytics with CSV export capabilities</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <div className="text-3xl mb-3">&#128276;</div>
          <h3 className="font-semibold text-lg mb-2">Notifications</h3>
          <p className="text-gray-500 text-sm">Push notifications for shift reminders and alerts</p>
        </div>
      </div>
    </div>
  )
}
