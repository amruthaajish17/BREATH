-- ============================================================================
-- BREATH Backend - Phase 4: Real-Time ESP32 Sensor Devices & Readings
-- Target: Supabase PostgreSQL (depends on 001_phase3_core_tables.sql)
-- Tables: public.sensor_devices, public.sensor_readings
-- Note: AAMOS-00 research records remain completely separate from these tables.
-- ============================================================================

-- ============================================================================
-- 1. public.sensor_devices
-- Stores registered ESP32 hardware devices linked to a patient profile.
-- Only stores SHA-256 hashed device secrets (never plaintext secrets).
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sensor_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    device_name TEXT NOT NULL CHECK (char_length(btrim(device_name)) > 0),
    device_identifier TEXT NOT NULL UNIQUE CHECK (char_length(btrim(device_identifier)) > 0),
    device_secret_hash TEXT NOT NULL CHECK (char_length(device_secret_hash) = 64),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sensor_devices_patient_id
    ON public.sensor_devices (patient_id);
CREATE INDEX IF NOT EXISTS idx_sensor_devices_identifier_active
    ON public.sensor_devices (device_identifier, is_active);

DROP TRIGGER IF EXISTS trg_sensor_devices_set_updated_at ON public.sensor_devices;
CREATE TRIGGER trg_sensor_devices_set_updated_at
    BEFORE UPDATE ON public.sensor_devices
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- Ensure only users with role = 'patient' can own sensor devices
CREATE OR REPLACE FUNCTION public.validate_sensor_device_patient_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_role TEXT;
BEGIN
    SELECT role INTO v_role FROM public.profiles WHERE id = NEW.patient_id;
    IF v_role IS DISTINCT FROM 'patient' THEN
        RAISE EXCEPTION 'sensor_devices.patient_id must reference a profile with role = patient';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_sensor_device_patient_role ON public.sensor_devices;
CREATE TRIGGER trg_validate_sensor_device_patient_role
    BEFORE INSERT OR UPDATE OF patient_id ON public.sensor_devices
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_sensor_device_patient_role();

-- ============================================================================
-- 2. public.sensor_readings
-- Stores real-time telemetry from ESP32 (MAX30102, DHT22, MQ135).
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sensor_readings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES public.sensor_devices(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    heart_rate NUMERIC(5, 2) CHECK (
        heart_rate IS NULL OR (heart_rate >= 25.0 AND heart_rate <= 250.0)
    ),
    spo2 NUMERIC(5, 2) CHECK (
        spo2 IS NULL OR (spo2 >= 50.0 AND spo2 <= 100.0)
    ),
    body_temperature NUMERIC(4, 2) CHECK (
        body_temperature IS NULL OR (body_temperature >= 30.0 AND body_temperature <= 45.0)
    ),
    room_temperature NUMERIC(5, 2) CHECK (
        room_temperature IS NULL OR (room_temperature >= -20.0 AND room_temperature <= 70.0)
    ),
    humidity NUMERIC(5, 2) CHECK (
        humidity IS NULL OR (humidity >= 0.0 AND humidity <= 100.0)
    ),
    air_quality NUMERIC(8, 2) CHECK (
        air_quality IS NULL OR (air_quality >= 0.0 AND air_quality <= 10000.0)
    ),
    recorded_at TIMESTAMPTZ NOT NULL,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_sensor_reading_has_measurement CHECK (
        heart_rate IS NOT NULL
        OR spo2 IS NOT NULL
        OR body_temperature IS NOT NULL
        OR room_temperature IS NOT NULL
        OR humidity IS NOT NULL
        OR air_quality IS NOT NULL
    )
);

CREATE INDEX IF NOT EXISTS idx_sensor_readings_patient_recorded_at
    ON public.sensor_readings (patient_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_device_recorded_at
    ON public.sensor_readings (device_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_received_at
    ON public.sensor_readings (received_at DESC);

-- Ensure device_id belongs to patient_id on every reading insert/update
CREATE OR REPLACE FUNCTION public.validate_sensor_reading_ownership()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_device_patient_id UUID;
BEGIN
    SELECT patient_id INTO v_device_patient_id
    FROM public.sensor_devices
    WHERE id = NEW.device_id;

    IF v_device_patient_id IS NULL OR v_device_patient_id <> NEW.patient_id THEN
        RAISE EXCEPTION 'sensor_readings.patient_id must match sensor_devices.patient_id';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_sensor_reading_ownership ON public.sensor_readings;
CREATE TRIGGER trg_validate_sensor_reading_ownership
    BEFORE INSERT OR UPDATE OF device_id, patient_id ON public.sensor_readings
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_sensor_reading_ownership();

-- ============================================================================
-- Enable Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.sensor_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensor_readings ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS Policies: public.sensor_devices
-- ============================================================================
DROP POLICY IF EXISTS "sensor_devices_select_own" ON public.sensor_devices;
CREATE POLICY "sensor_devices_select_own"
    ON public.sensor_devices
    FOR SELECT
    TO authenticated
    USING (auth.uid() = patient_id);

DROP POLICY IF EXISTS "sensor_devices_insert_own" ON public.sensor_devices;
CREATE POLICY "sensor_devices_insert_own"
    ON public.sensor_devices
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = patient_id
        AND public.current_user_role() = 'patient'
    );

DROP POLICY IF EXISTS "sensor_devices_update_own" ON public.sensor_devices;
CREATE POLICY "sensor_devices_update_own"
    ON public.sensor_devices
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = patient_id)
    WITH CHECK (
        auth.uid() = patient_id
        AND public.current_user_role() = 'patient'
    );

DROP POLICY IF EXISTS "sensor_devices_delete_own" ON public.sensor_devices;
CREATE POLICY "sensor_devices_delete_own"
    ON public.sensor_devices
    FOR DELETE
    TO authenticated
    USING (auth.uid() = patient_id);

DROP POLICY IF EXISTS "sensor_devices_admin_all" ON public.sensor_devices;
CREATE POLICY "sensor_devices_admin_all"
    ON public.sensor_devices
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ============================================================================
-- RLS Policies: public.sensor_readings
-- Patients see only their own readings; approved caregivers with
-- view_health_data = TRUE can read; caregivers cannot submit readings.
-- ============================================================================
DROP POLICY IF EXISTS "sensor_readings_select_own" ON public.sensor_readings;
CREATE POLICY "sensor_readings_select_own"
    ON public.sensor_readings
    FOR SELECT
    TO authenticated
    USING (auth.uid() = patient_id);

DROP POLICY IF EXISTS "sensor_readings_select_permitted_caregiver" ON public.sensor_readings;
CREATE POLICY "sensor_readings_select_permitted_caregiver"
    ON public.sensor_readings
    FOR SELECT
    TO authenticated
    USING (public.can_caregiver_view_patient(patient_id));

DROP POLICY IF EXISTS "sensor_readings_insert_own" ON public.sensor_readings;
CREATE POLICY "sensor_readings_insert_own"
    ON public.sensor_readings
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = patient_id
        AND public.current_user_role() = 'patient'
    );

DROP POLICY IF EXISTS "sensor_readings_admin_all" ON public.sensor_readings;
CREATE POLICY "sensor_readings_admin_all"
    ON public.sensor_readings
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ============================================================================
-- Secure RPC functions for ESP32 device authentication & ingestion
-- Allows the FastAPI backend to verify hashed device secrets and store
-- readings using only the Supabase publishable key (no service-role key).
-- Never returns device_secret_hash.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.authenticate_sensor_device(
    p_device_identifier TEXT,
    p_device_secret_hash TEXT
)
RETURNS TABLE (
    id UUID,
    patient_id UUID,
    device_name TEXT,
    device_identifier TEXT,
    is_active BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        d.id,
        d.patient_id,
        d.device_name,
        d.device_identifier,
        d.is_active
    FROM public.sensor_devices AS d
    WHERE d.device_identifier = p_device_identifier
      AND d.device_secret_hash = p_device_secret_hash
    LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.ingest_sensor_reading(
    p_device_identifier TEXT,
    p_device_secret_hash TEXT,
    p_heart_rate NUMERIC,
    p_spo2 NUMERIC,
    p_body_temperature NUMERIC,
    p_room_temperature NUMERIC,
    p_humidity NUMERIC,
    p_air_quality NUMERIC,
    p_recorded_at TIMESTAMPTZ
)
RETURNS SETOF public.sensor_readings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_device RECORD;
    v_owner_role TEXT;
BEGIN
    SELECT d.id, d.patient_id, d.is_active
    INTO v_device
    FROM public.sensor_devices AS d
    WHERE d.device_identifier = p_device_identifier
      AND d.device_secret_hash = p_device_secret_hash
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid device credentials' USING ERRCODE = 'P0001';
    END IF;

    IF NOT v_device.is_active THEN
        RAISE EXCEPTION 'Device is inactive' USING ERRCODE = 'P0002';
    END IF;

    SELECT p.role INTO v_owner_role
    FROM public.profiles AS p
    WHERE p.id = v_device.patient_id;

    IF v_owner_role IS DISTINCT FROM 'patient' THEN
        RAISE EXCEPTION 'Device owner must be a patient' USING ERRCODE = 'P0003';
    END IF;

    RETURN QUERY
    INSERT INTO public.sensor_readings (
        device_id,
        patient_id,
        heart_rate,
        spo2,
        body_temperature,
        room_temperature,
        humidity,
        air_quality,
        recorded_at,
        received_at
    )
    VALUES (
        v_device.id,
        v_device.patient_id,
        p_heart_rate,
        p_spo2,
        p_body_temperature,
        p_room_temperature,
        p_humidity,
        p_air_quality,
        p_recorded_at,
        NOW()
    )
    RETURNING *;
END;
$$;

REVOKE ALL ON FUNCTION public.authenticate_sensor_device(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ingest_sensor_reading(
    TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC, TIMESTAMPTZ
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.authenticate_sensor_device(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_sensor_reading(
    TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC, TIMESTAMPTZ
) TO anon, authenticated;
