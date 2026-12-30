-- Complete, idempotent fix for 42501: permission denied for table applications
-- Run this entire script in Supabase Dashboard -> SQL Editor.

-- 1. Revoke anonymous access to protect student privacy
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.applications FROM anon;
REVOKE ALL ON TABLE public.application_status_history FROM anon;

-- 2. Grant schema, table, and function privileges to authenticated users
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.applications TO authenticated;
GRANT SELECT, INSERT ON TABLE public.application_status_history TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 3. Ensure Row Level Security remains enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;

-- 4. Backfill profiles for any auth.users missing a profile row (required by created_by FK)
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

-- 5. INSERT policy: allow authenticated users to submit their own applications (created_by = auth.uid())
DROP POLICY IF EXISTS "Active staff can create applications" ON public.applications;
DROP POLICY IF EXISTS "Authenticated users can create own applications" ON public.applications;
CREATE POLICY "Authenticated users can create own applications"
  ON public.applications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_staff() AND created_by = auth.uid());

-- 6. SELECT policy: admins & active staff view all applications; users can also view their own
DROP POLICY IF EXISTS "Active staff can view all applications" ON public.applications;
DROP POLICY IF EXISTS "Authorized staff and admins can view all applications" ON public.applications;
CREATE POLICY "Authorized staff and admins can view all applications"
  ON public.applications FOR SELECT
  TO authenticated
  USING (public.is_admin() OR public.is_active_staff() OR created_by = auth.uid());
