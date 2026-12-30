-- Bus Pass Management System - Initial Schema & RLS
-- Run this in your Supabase SQL Editor

-- Enable pgcrypto for gen_random_uuid() if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'worker' CHECK (role IN ('admin', 'worker')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. APPLICATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_number TEXT NOT NULL UNIQUE,
  student_name TEXT NOT NULL,
  aadhaar_last_four CHAR(4) NOT NULL CHECK (aadhaar_last_four ~ '^[0-9]{4}$'),
  phone_number TEXT NOT NULL CHECK (phone_number ~ '^[0-9]{10}$'),
  college_name TEXT NOT NULL,
  bus_route TEXT NOT NULL,
  application_date DATE NOT NULL DEFAULT CURRENT_DATE,
  remarks TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN PROGRESS', 'COMPLETED', 'DELIVERED')),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  delivered_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_applications_number ON public.applications (application_number);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications (status);
CREATE INDEX IF NOT EXISTS idx_applications_date ON public.applications (application_date DESC);
CREATE INDEX IF NOT EXISTS idx_applications_phone ON public.applications (phone_number);
CREATE INDEX IF NOT EXISTS idx_applications_aadhaar_last_four ON public.applications (aadhaar_last_four);

-- ============================================================================
-- 3. APPLICATION STATUS HISTORY TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.application_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  old_status TEXT CHECK (old_status IS NULL OR old_status IN ('PENDING', 'IN PROGRESS', 'COMPLETED', 'DELIVERED')),
  new_status TEXT NOT NULL CHECK (new_status IN ('PENDING', 'IN PROGRESS', 'COMPLETED', 'DELIVERED')),
  changed_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  note TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_status_history_app_id ON public.application_status_history (application_id, changed_at DESC);

-- ============================================================================
-- 4. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

-- Automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Automatically create profile when a new auth user signs up.
-- The very first user created in the system becomes 'admin'; subsequent users default to 'worker'.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
  assigned_role TEXT;
BEGIN
  SELECT COUNT(*) INTO user_count FROM public.profiles;
  IF user_count = 0 THEN
    assigned_role := 'admin';
  ELSE
    assigned_role := COALESCE(NEW.raw_user_meta_data->>'role', 'worker');
    IF assigned_role NOT IN ('admin', 'worker') THEN
      assigned_role := 'worker';
    END IF;
  END IF;

  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    assigned_role
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Automatically set delivered_at / delivered_by when status changes to DELIVERED
CREATE OR REPLACE FUNCTION public.handle_application_delivery_timestamps()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'DELIVERED' AND (OLD.status IS DISTINCT FROM 'DELIVERED') THEN
    NEW.delivered_at := COALESCE(NEW.delivered_at, NOW());
    NEW.delivered_by := COALESCE(NEW.delivered_by, auth.uid());
  ELSIF NEW.status <> 'DELIVERED' AND OLD.status = 'DELIVERED' THEN
    NEW.delivered_at := NULL;
    NEW.delivered_by := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_application_delivery_timestamps ON public.applications;
CREATE TRIGGER trg_application_delivery_timestamps
  BEFORE UPDATE OF status ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_application_delivery_timestamps();

-- Automatically record status changes in application_status_history
CREATE OR REPLACE FUNCTION public.log_application_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.application_status_history (application_id, old_status, new_status, changed_by, note)
    VALUES (NEW.id, NULL, NEW.status, NEW.created_by, 'Application registered');
  ELSIF TG_OP = 'UPDATE' AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    INSERT INTO public.application_status_history (application_id, old_status, new_status, changed_by, note)
    VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      COALESCE(auth.uid(), NEW.created_by),
      CASE
        WHEN NEW.status = 'DELIVERED' THEN 'Bus pass marked as delivered'
        ELSE 'Status updated'
      END
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_application_status ON public.applications;
CREATE TRIGGER trg_log_application_status
  AFTER INSERT OR UPDATE OF status ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION public.log_application_status_change();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;

-- Helper functions for RLS policies
CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_active = TRUE
  );
$$;

-- PROFILES POLICIES
DROP POLICY IF EXISTS "Active staff can view profiles" ON public.profiles;
CREATE POLICY "Active staff can view profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (public.is_active_staff() OR id = auth.uid());

DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
CREATE POLICY "Admins can update any profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users can update own non-privileged profile" ON public.profiles;
CREATE POLICY "Users can update own non-privileged profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() AND public.is_active_staff())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
    AND is_active = (SELECT is_active FROM public.profiles WHERE id = auth.uid())
  );

-- APPLICATIONS POLICIES
DROP POLICY IF EXISTS "Active staff can view all applications" ON public.applications;
CREATE POLICY "Active staff can view all applications"
  ON public.applications FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Active staff can create applications" ON public.applications;
CREATE POLICY "Active staff can create applications"
  ON public.applications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_staff() AND created_by = auth.uid());

DROP POLICY IF EXISTS "Active staff can update applications" ON public.applications;
CREATE POLICY "Active staff can update applications"
  ON public.applications FOR UPDATE
  TO authenticated
  USING (public.is_active_staff())
  WITH CHECK (public.is_active_staff());

DROP POLICY IF EXISTS "Only admins can delete applications" ON public.applications;
CREATE POLICY "Only admins can delete applications"
  ON public.applications FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- APPLICATION STATUS HISTORY POLICIES (Immutable audit trail)
DROP POLICY IF EXISTS "Active staff can view status history" ON public.application_status_history;
CREATE POLICY "Active staff can view status history"
  ON public.application_status_history FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Active staff can insert status history" ON public.application_status_history;
CREATE POLICY "Active staff can insert status history"
  ON public.application_status_history FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_staff() AND changed_by = auth.uid());

-- ============================================================================
-- 6. EXPLICIT TABLE & FUNCTION GRANTS
-- ============================================================================

REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.applications FROM anon;
REVOKE ALL ON TABLE public.application_status_history FROM anon;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.applications TO authenticated;
GRANT SELECT, INSERT ON TABLE public.application_status_history TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
