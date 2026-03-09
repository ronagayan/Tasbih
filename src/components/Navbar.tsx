'use client'

import Link from 'next/link'
import { useAuth } from './AuthProvider'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function Navbar() {
  const { user, profile, signOut } = useAuth()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    router.push('/login')
  }

  if (!user) return null

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/dashboard" className="text-xl font-bold text-blue-600">
              ShiftTrack
            </Link>
            <div className="hidden sm:ml-8 sm:flex sm:space-x-4">
              <Link
                href="/dashboard"
                className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium"
              >
                Dashboard
              </Link>
              {profile?.role === 'employer' && (
                <>
                  <Link
                    href="/admin"
                    className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    Workers
                  </Link>
                  <Link
                    href="/reports"
                    className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    Reports
                  </Link>
                </>
              )}
              <Link
                href="/settings"
                className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium"
              >
                Settings
              </Link>
            </div>
          </div>
          <div className="hidden sm:flex sm:items-center sm:space-x-4">
            <span className="text-sm text-gray-500">
              {profile?.full_name}{' '}
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                {profile?.role}
              </span>
            </span>
            <button
              onClick={handleSignOut}
              className="text-gray-500 hover:text-red-600 text-sm font-medium"
            >
              Sign Out
            </button>
          </div>
          {/* Mobile menu button */}
          <div className="flex items-center sm:hidden">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="text-gray-500 hover:text-gray-700 p-2"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>
      {/* Mobile menu */}
      {menuOpen && (
        <div className="sm:hidden border-t border-gray-200 bg-white">
          <div className="px-2 pt-2 pb-3 space-y-1">
            <Link href="/dashboard" className="block px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-md text-base font-medium" onClick={() => setMenuOpen(false)}>
              Dashboard
            </Link>
            {profile?.role === 'employer' && (
              <>
                <Link href="/admin" className="block px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-md text-base font-medium" onClick={() => setMenuOpen(false)}>
                  Workers
                </Link>
                <Link href="/reports" className="block px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-md text-base font-medium" onClick={() => setMenuOpen(false)}>
                  Reports
                </Link>
              </>
            )}
            <Link href="/settings" className="block px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-md text-base font-medium" onClick={() => setMenuOpen(false)}>
              Settings
            </Link>
            <div className="border-t border-gray-200 pt-2 mt-2">
              <p className="px-3 py-1 text-sm text-gray-500">{profile?.full_name} ({profile?.role})</p>
              <button onClick={handleSignOut} className="block w-full text-left px-3 py-2 text-red-600 hover:bg-gray-50 rounded-md text-base font-medium">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}
