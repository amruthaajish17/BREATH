-- ============================================================================
-- BREATH Backend - Phase 3: Core User, Patient, and Caregiver Tables
-- Target: Supabase PostgreSQL
-- Tables: public.profiles, public.patient_profiles, public.caregiver_patient_links
-- ============================================================================

-- Ensure pgcrypto is available for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared trigger function to keep updated_at current on every row update
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. public.profiles
-- Maps 1-to-1 to Supabase Auth users (auth.users). Never stores passwords.
-- Allowed roles: 'patient', 'caregiver', 'admin' (no doctor accounts).
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL CHECK (char_length(btrim(full_name)) > 0),
    email TEXT NOT NULL UNIQUE CHECK (char_length(btrim(email)) > 0),
    role TEXT NOT NULL DEFAULT 'patient' CHECK (role IN ('patient', 'caregiver', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (lower(email));

DROP TRIGGER IF EXISTS trg_profiles_set_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_set_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. public.patient_profiles
-- Clinical baseline details for users with role = 'patient'.
-- Height is in centimeters (cm); personal_best_pef is in L/min.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.patient_profiles (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    date_of_birth DATE CHECK (date_of_birth IS NULL OR date_of_birth <= CURRENT_DATE),
    asthma_severity TEXT CHECK (
        asthma_severity IS NULL
        OR asthma_severity IN ('intermittent', 'mild', 'moderate', 'severe')
    ),
    height NUMERIC(5, 2) CHECK (height IS NULL OR (height > 0 AND height <= 300)),
    personal_best_pef NUMERIC(6, 2) CHECK (
        personal_best_pef IS NULL
        OR (personal_best_pef > 0 AND personal_best_pef <= 1000)
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_patient_profiles_set_updated_at ON public.patient_profiles;
CREATE TRIGGER trg_patient_profiles_set_updated_at
    BEFORE UPDATE ON public.patient_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. public.caregiver_patient_links
-- Permissioned link between a patient and a caregiver.
-- Prevents duplicates and self-links.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.caregiver_patient_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    caregiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    receive_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    view_health_data BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_caregiver_patient_pair UNIQUE (patient_id, caregiver_id),
    CONSTRAINT chk_caregiver_not_self CHECK (patient_id <> caregiver_id)
);

CREATE INDEX IF NOT EXISTS idx_caregiver_links_patient_id
    ON public.caregiver_patient_links (patient_id);
CREATE INDEX IF NOT EXISTS idx_caregiver_links_caregiver_id
    ON public.caregiver_patient_links (caregiver_id);
CREATE INDEX IF NOT EXISTS idx_caregiver_links_status
    ON public.caregiver_patient_links (status);

DROP TRIGGER IF EXISTS trg_caregiver_links_set_updated_at ON public.caregiver_patient_links;
CREATE TRIGGER trg_caregiver_links_set_updated_at
    BEFORE UPDATE ON public.caregiver_patient_links
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- Role-validation trigger on caregiver_patient_links
-- Ensures patient_id belongs to a 'patient' and caregiver_id to a 'caregiver'.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.validate_caregiver_link_roles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_patient_role TEXT;
    v_caregiver_role TEXT;
BEGIN
    SELECT role INTO v_patient_role FROM public.profiles WHERE id = NEW.patient_id;
    SELECT role INTO v_caregiver_role FROM public.profiles WHERE id = NEW.caregiver_id;

    IF v_patient_role IS DISTINCT FROM 'patient' THEN
        RAISE EXCEPTION 'patient_id must reference a profile with role = patient';
    END IF;

    IF v_caregiver_role IS DISTINCT FROM 'caregiver' THEN
        RAISE EXCEPTION 'caregiver_id must reference a profile with role = caregiver';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_caregiver_link_roles ON public.caregiver_patient_links;
CREATE TRIGGER trg_validate_caregiver_link_roles
    BEFORE INSERT OR UPDATE OF patient_id, caregiver_id ON public.caregiver_patient_links
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_caregiver_link_roles();

-- ============================================================================
-- SECURITY DEFINER RLS helper functions (prevent RLS recursion)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role
    FROM public.profiles
    WHERE id = auth.uid();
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
        WHERE id = auth.uid()
          AND role = 'admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.can_caregiver_view_patient(target_patient_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.caregiver_patient_links
        WHERE patient_id = target_patient_id
          AND caregiver_id = auth.uid()
          AND status = 'approved'
          AND view_health_data = TRUE
    );
$$;

CREATE OR REPLACE FUNCTION public.is_linked_party(target_profile_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.caregiver_patient_links
        WHERE (patient_id = auth.uid() AND caregiver_id = target_profile_id)
           OR (caregiver_id = auth.uid() AND patient_id = target_profile_id AND status = 'approved')
    );
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_caregiver_view_patient(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_linked_party(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_caregiver_view_patient(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_linked_party(UUID) TO authenticated;

-- ============================================================================
-- Enable Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.caregiver_patient_links ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS Policies: public.profiles
-- ============================================================================
DROP POLICY IF EXISTS "profiles_select_self_or_linked" ON public.profiles;
CREATE POLICY "profiles_select_self_or_linked"
    ON public.profiles
    FOR SELECT
    TO authenticated
    USING (
        auth.uid() = id
        OR public.is_linked_party(id)
    );

DROP POLICY IF EXISTS "profiles_insert_self" ON public.profiles;
CREATE POLICY "profiles_insert_self"
    ON public.profiles
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = id
        AND role IN ('patient', 'caregiver')
    );

DROP POLICY IF EXISTS "profiles_update_self_no_role_change" ON public.profiles;
CREATE POLICY "profiles_update_self_no_role_change"
    ON public.profiles
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id
        AND role = public.current_user_role()
    );

-- Separate admin policies for profiles
DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all"
    ON public.profiles
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ============================================================================
-- RLS Policies: public.patient_profiles
-- Patients access only their own data; caregivers only when approved AND
-- view_health_data = TRUE; admins handled separately.
-- ============================================================================
DROP POLICY IF EXISTS "patient_profiles_select_own" ON public.patient_profiles;
CREATE POLICY "patient_profiles_select_own"
    ON public.patient_profiles
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "patient_profiles_select_permitted_caregiver" ON public.patient_profiles;
CREATE POLICY "patient_profiles_select_permitted_caregiver"
    ON public.patient_profiles
    FOR SELECT
    TO authenticated
    USING (public.can_caregiver_view_patient(user_id));

DROP POLICY IF EXISTS "patient_profiles_insert_own" ON public.patient_profiles;
CREATE POLICY "patient_profiles_insert_own"
    ON public.patient_profiles
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = user_id
        AND public.current_user_role() = 'patient'
    );

DROP POLICY IF EXISTS "patient_profiles_update_own" ON public.patient_profiles;
CREATE POLICY "patient_profiles_update_own"
    ON public.patient_profiles
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (
        auth.uid() = user_id
        AND public.current_user_role() = 'patient'
    );

-- Separate admin policies for patient_profiles
DROP POLICY IF EXISTS "patient_profiles_admin_all" ON public.patient_profiles;
CREATE POLICY "patient_profiles_admin_all"
    ON public.patient_profiles
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ============================================================================
-- RLS Policies: public.caregiver_patient_links
-- Both patient and caregiver can view links involving them.
-- Caregivers can only create 'pending' requests with view_health_data = FALSE.
-- Only the patient (or admin) can approve/reject or grant permissions.
-- ============================================================================
DROP POLICY IF EXISTS "caregiver_links_select_participant" ON public.caregiver_patient_links;
CREATE POLICY "caregiver_links_select_participant"
    ON public.caregiver_patient_links
    FOR SELECT
    TO authenticated
    USING (
        auth.uid() = patient_id
        OR auth.uid() = caregiver_id
    );

DROP POLICY IF EXISTS "caregiver_links_insert_participant" ON public.caregiver_patient_links;
CREATE POLICY "caregiver_links_insert_participant"
    ON public.caregiver_patient_links
    FOR INSERT
    TO authenticated
    WITH CHECK (
        (
            auth.uid() = patient_id
            AND public.current_user_role() = 'patient'
        )
        OR (
            auth.uid() = caregiver_id
            AND public.current_user_role() = 'caregiver'
            AND status = 'pending'
            AND view_health_data = FALSE
        )
    );

DROP POLICY IF EXISTS "caregiver_links_update_patient_only" ON public.caregiver_patient_links;
CREATE POLICY "caregiver_links_update_patient_only"
    ON public.caregiver_patient_links
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = patient_id)
    WITH CHECK (auth.uid() = patient_id);

DROP POLICY IF EXISTS "caregiver_links_delete_participant" ON public.caregiver_patient_links;
CREATE POLICY "caregiver_links_delete_participant"
    ON public.caregiver_patient_links
    FOR DELETE
    TO authenticated
    USING (
        auth.uid() = patient_id
        OR auth.uid() = caregiver_id
    );

-- Separate admin policies for caregiver_patient_links
DROP POLICY IF EXISTS "caregiver_links_admin_all" ON public.caregiver_patient_links;
CREATE POLICY "caregiver_links_admin_all"
    ON public.caregiver_patient_links
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());
