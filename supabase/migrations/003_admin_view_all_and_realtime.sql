-- Ensure Admins & active staff can view ALL applications across all users,
-- and enable Supabase Realtime for live Admin Dashboard updates.
-- Run this in Supabase Dashboard -> SQL Editor.

-- 1. Remove any per-user (created_by = auth.uid()) SELECT policies on applications if present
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

-- 2. Allow authorized Admins and active centre staff to SELECT all applications
CREATE POLICY "Authorized staff and admins can view all applications"
  ON public.applications FOR SELECT
  TO authenticated
  USING (public.is_admin() OR public.is_active_staff());

-- 3. Enable Realtime on public.applications so new submissions appear live on the Admin Dashboard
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
