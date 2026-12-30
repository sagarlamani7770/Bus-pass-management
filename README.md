# Bus Pass Management System

A responsive administrative dashboard for computer centres to register student bus-pass applications, track processing statuses, search and verify students at collection, and export reports.

## Tech Stack
- **Frontend:** React + TypeScript + Vite
- **Styling:** Tailwind CSS v4
- **Backend & Auth:** Supabase (PostgreSQL, Row Level Security, Supabase Auth, Realtime)

## Setup Instructions

### 1. Create a Supabase Project & Run Schema
1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard.
3. Paste and run the contents of [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql).
   - Creates `profiles`, `applications`, and `application_status_history` tables.
   - Enables Row Level Security (RLS) on all tables.
   - Adds triggers for `updated_at`, automatic `delivered_at` timestamps, and immutable status audit logging.
   - Automatically assigns the `'admin'` role to the first registered user.

### 2. Configure Environment Variables
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings -> API** in Supabase.

### 3. (Optional) Deploy `create-worker` Edge Function
To allow Admins to create worker accounts directly from the **Workers** page without signing out:
```bash
supabase functions deploy create-worker
```

### 4. Run Locally
```bash
npm install
npm run dev
```

## Security Notes
- Only the last 4 digits of Aadhaar numbers (`aadhaar_last_four`) are stored in the database and displayed as `XXXX-XXXX-1234`.
- No `service_role` key is ever used in the frontend.
- All database access is restricted to authenticated, active staff via Supabase RLS.
