# ShiftTrack - Shift Tracking PWA

A progressive web app for tracking worker shifts. Workers can clock in/out, and employers can view summaries, edit shifts, and generate reports.

## Features

- **Worker Dashboard**: One-tap clock in/out with shift history
- **Employer Dashboard**: View all workers, their status, and shift summaries
- **Shift Editing**: Employers can edit any shift with mandatory reason logging
- **Edit History**: Full audit trail of all shift modifications
- **Reports & Analytics**: Charts (bar, pie, line) with date range filtering
- **CSV Export**: Export shift data for any worker or all workers
- **Push Notifications**: Shift reminders and late arrival alerts
- **PWA**: Installable, offline-capable, mobile-friendly
- **Role-based Access**: Worker and employer roles with Supabase RLS policies

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database & Auth**: Supabase (PostgreSQL + Auth)
- **Styling**: Tailwind CSS v4
- **Charts**: Recharts
- **PWA**: Custom service worker with offline support

## Getting Started

### 1. Create a Supabase Project

Go to [supabase.com](https://supabase.com) and create a new project.

### 2. Run the Database Schema

Copy the contents of `supabase-schema.sql` and run it in your Supabase SQL Editor.

### 3. Configure Environment Variables

```bash
cp .env.local.example .env.local
```

Fill in your Supabase project URL and anon key from your project's API settings.

### 4. Install Dependencies

```bash
npm install
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
src/
├── app/
│   ├── admin/              # Employer dashboard & worker detail pages
│   │   └── worker/[id]/    # Individual worker shift management
│   ├── auth/callback/      # Supabase auth callback
│   ├── dashboard/          # Worker dashboard (clock in/out)
│   ├── login/              # Login page
│   ├── register/           # Registration page (worker/employer)
│   ├── reports/            # Analytics & CSV export
│   └── settings/           # Notification preferences
├── components/
│   ├── AuthProvider.tsx     # Auth context provider
│   ├── Navbar.tsx           # Responsive navigation
│   └── ServiceWorkerRegistration.tsx
├── lib/
│   ├── supabase/           # Supabase client configs
│   └── utils.ts            # Shift calculations, formatting, CSV export
├── types/                  # TypeScript type definitions
└── middleware.ts            # Auth middleware
```
