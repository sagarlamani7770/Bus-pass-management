-- Fix table privileges (GRANTS) and ensure admin profile & RLS policies are active
-- Run this in your Supabase Dashboard -> SQL Editor

-- 1. Revoke anonymous access to sensitive tables
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.applications FROM anon;
REVOKE ALL ON TABLE public.application_status_history FROM anon;

-- 2. Grant schema & table privileges to authenticated users (RLS still enforces row-level authorization)
GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.applications TO authenticated;
GRANT SELECT, INSERT ON TABLE public.application_status_history TO authenticated;

-- 3. Grant execute on RLS helper functions
GRANT EXECUTE ON FUNCTION public.is_active_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 4. Ensure RLS remains enabled on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;

-- 5. Backfill profiles for any auth.users created before the on_auth_user_created trigger existed
-- Assigns 'admin' to the earliest user if no profiles exist yet.
INSERT INTO public.profiles (id, full_name, email, role, is_active)
SELECT
  u.id,
  COALESCE(NULLIF(u.raw_user_meta_data->>'full_name', ''), split_part(u.email, '@', 1)),
  u.email,
  CASE
    WHEN (SELECT COUNT(*) FROM public.profiles) = 0
     AND u.id = (SELECT id FROM auth.users ORDER BY created_at ASC LIMIT 1)
    THEN 'admin'
    ELSE 'worker'
  END,
  TRUE
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 6. Recreate SELECT policy on applications to ensure active authorized staff (admin/worker) can read dashboard data
DROP POLICY IF EXISTS "Active staff can view all applications" ON public.applications;
CREATE POLICY "Active staff can view all applications"
  ON public.applications FOR SELECT
  TO authenticated
  USING (public.is_active_staff());
