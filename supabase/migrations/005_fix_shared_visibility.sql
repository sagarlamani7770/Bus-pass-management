-- Fix shared visibility across all authenticated centre users (Admin & Staff)
-- Run this in Supabase Dashboard -> SQL Editor for project iznnfxavuhowyiqoamcp.

-- 1. Ensure every registered auth user has an active profile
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

UPDATE public.profiles SET is_active = TRUE WHERE is_active IS DISTINCT FROM TRUE;

-- 2. Drop ALL existing SELECT policies on public.applications (removes any created_by = auth.uid() restriction)
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'applications'
      AND cmd = 'SELECT'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.applications', pol.policyname);
  END LOOP;
END;
$$;

-- 3. Allow all active centre staff & admins to view ALL applications
CREATE POLICY "Centre staff and admins can view all applications"
  ON public.applications FOR SELECT
  TO authenticated
  USING (public.is_admin() OR public.is_active_staff());

-- 4. Enable Realtime so both browsers see new applications immediately
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'applications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.applications;
  END IF;
END;
$$;

-- 5. Verify active policies on public.applications
SELECT policyname, cmd, roles, qual
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'applications';
