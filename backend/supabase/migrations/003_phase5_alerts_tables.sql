-- ============================================================================
-- BREATH Backend - Phase 5: Alert Evaluation & Notification Foundation
-- Target: Supabase PostgreSQL (depends on 001 and 002 migrations)
-- Tables: public.alerts, public.alert_notifications
-- ============================================================================

-- ============================================================================
-- Helper: Check if authenticated caregiver is approved with receive_alerts=TRUE
-- ============================================================================
CREATE OR REPLACE FUNCTION public.can_caregiver_receive_alerts(target_patient_id UUID)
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
          AND receive_alerts = TRUE
    );
$$;

REVOKE ALL ON FUNCTION public.can_caregiver_receive_alerts(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_caregiver_receive_alerts(UUID) TO authenticated;

-- ============================================================================
-- 0. public.patient_alert_thresholds
-- Stores patient-specific, clinician-approved alert thresholds.
-- No medical thresholds are invented; patients without approved rows
-- will not generate clinical alerts.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.patient_alert_thresholds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    rule_key TEXT NOT NULL CHECK (char_length(btrim(rule_key)) > 0),
    metric TEXT NOT NULL CHECK (
        metric IN ('heart_rate', 'spo2', 'body_temperature', 'room_temperature', 'humidity', 'air_quality')
    ),
    operator TEXT NOT NULL CHECK (operator IN ('gt', 'gte', 'lt', 'lte')),
    threshold_value NUMERIC(10, 2) NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    cooldown_seconds INTEGER NOT NULL DEFAULT 900 CHECK (cooldown_seconds >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    clinician_approved BOOLEAN NOT NULL DEFAULT FALSE,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_patient_alert_rule UNIQUE (patient_id, rule_key)
);

CREATE INDEX IF NOT EXISTS idx_patient_alert_thresholds_patient_active
    ON public.patient_alert_thresholds (patient_id, is_active, clinician_approved);

DROP TRIGGER IF EXISTS trg_patient_alert_thresholds_set_updated_at ON public.patient_alert_thresholds;
CREATE TRIGGER trg_patient_alert_thresholds_set_updated_at
    BEFORE UPDATE ON public.patient_alert_thresholds
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.patient_alert_thresholds ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "patient_alert_thresholds_select_own" ON public.patient_alert_thresholds;
CREATE POLICY "patient_alert_thresholds_select_own"
    ON public.patient_alert_thresholds
    FOR SELECT
    TO authenticated
    USING (auth.uid() = patient_id);

DROP POLICY IF EXISTS "patient_alert_thresholds_select_caregiver" ON public.patient_alert_thresholds;
CREATE POLICY "patient_alert_thresholds_select_caregiver"
    ON public.patient_alert_thresholds
    FOR SELECT
    TO authenticated
    USING (public.can_caregiver_receive_alerts(patient_id));

DROP POLICY IF EXISTS "patient_alert_thresholds_admin_all" ON public.patient_alert_thresholds;
CREATE POLICY "patient_alert_thresholds_admin_all"
    ON public.patient_alert_thresholds
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ============================================================================
-- 1. public.alerts
-- Stores threshold-triggered alerts for patients with cooldown deduplication.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reading_id UUID REFERENCES public.sensor_readings(id) ON DELETE SET NULL,
    rule_key TEXT NOT NULL CHECK (char_length(btrim(rule_key)) > 0),
    metric TEXT NOT NULL CHECK (char_length(btrim(metric)) > 0),
    observed_value NUMERIC(10, 2) NOT NULL,
    threshold_value NUMERIC(10, 2) NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
    message TEXT NOT NULL CHECK (char_length(btrim(message)) > 0),
    acknowledged_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    acknowledged_at TIMESTAMPTZ,
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_alerts_patient_triggered_at
    ON public.alerts (patient_id, triggered_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_patient_rule_triggered
    ON public.alerts (patient_id, rule_key, triggered_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_status
    ON public.alerts (status);

DROP TRIGGER IF EXISTS trg_alerts_set_updated_at ON public.alerts;
CREATE TRIGGER trg_alerts_set_updated_at
    BEFORE UPDATE ON public.alerts
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. public.alert_notifications
-- Audit log of email/push notification attempts (sent, skipped_unconfigured, failed).
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.alert_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_id UUID NOT NULL REFERENCES public.alerts(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    recipient_role TEXT NOT NULL CHECK (recipient_role IN ('patient', 'caregiver')),
    channel TEXT NOT NULL CHECK (channel IN ('email', 'push')),
    delivery_status TEXT NOT NULL CHECK (
        delivery_status IN ('sent', 'skipped_unconfigured', 'failed')
    ),
    detail TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_alert_notifications_alert_id
    ON public.alert_notifications (alert_id);
CREATE INDEX IF NOT EXISTS idx_alert_notifications_recipient_created
    ON public.alert_notifications (recipient_id, created_at DESC);

-- ============================================================================
-- Enable Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alert_notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies: public.alerts
DROP POLICY IF EXISTS "alerts_select_own" ON public.alerts;
CREATE POLICY "alerts_select_own"
    ON public.alerts
    FOR SELECT
    TO authenticated
    USING (auth.uid() = patient_id);

DROP POLICY IF EXISTS "alerts_select_permitted_caregiver" ON public.alerts;
CREATE POLICY "alerts_select_permitted_caregiver"
    ON public.alerts
    FOR SELECT
    TO authenticated
    USING (public.can_caregiver_receive_alerts(patient_id));

-- Direct UPDATE by patients/caregivers is intentionally disallowed so callers
-- cannot alter severity, metric, threshold_value, message, patient_id, or reading_id.
-- Acknowledgement is performed exclusively through public.acknowledge_alert(UUID).
DROP POLICY IF EXISTS "alerts_update_patient_or_caregiver" ON public.alerts;

DROP POLICY IF EXISTS "alerts_admin_all" ON public.alerts;
CREATE POLICY "alerts_admin_all"
    ON public.alerts
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- RLS Policies: public.alert_notifications
DROP POLICY IF EXISTS "alert_notifications_select_recipient" ON public.alert_notifications;
CREATE POLICY "alert_notifications_select_recipient"
    ON public.alert_notifications
    FOR SELECT
    TO authenticated
    USING (auth.uid() = recipient_id);

DROP POLICY IF EXISTS "alert_notifications_admin_all" ON public.alert_notifications;
CREATE POLICY "alert_notifications_admin_all"
    ON public.alert_notifications
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ============================================================================
-- Secure RPCs for device-triggered alert creation & recipient lookup
-- Avoids needing a Supabase service_role key during ESP32 ingestion.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_active_alert_thresholds_for_device(
    p_device_identifier TEXT,
    p_device_secret_hash TEXT
)
RETURNS SETOF public.patient_alert_thresholds
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_device RECORD;
BEGIN
    SELECT d.id, d.patient_id, d.is_active
    INTO v_device
    FROM public.sensor_devices AS d
    WHERE d.device_identifier = p_device_identifier
      AND d.device_secret_hash = p_device_secret_hash
    LIMIT 1;

    IF NOT FOUND OR NOT v_device.is_active THEN
        RAISE EXCEPTION 'Unauthorized or inactive device' USING ERRCODE = 'P0001';
    END IF;

    RETURN QUERY
    SELECT t.*
    FROM public.patient_alert_thresholds AS t
    WHERE t.patient_id = v_device.patient_id
      AND t.is_active = TRUE
      AND t.clinician_approved = TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.acknowledge_alert(
    p_alert_id UUID
)
RETURNS SETOF public.alerts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_caller_id UUID;
    v_alert public.alerts%ROWTYPE;
BEGIN
    v_caller_id := auth.uid();
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
    END IF;

    SELECT * INTO v_alert
    FROM public.alerts
    WHERE id = p_alert_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Alert not found' USING ERRCODE = 'P0004';
    END IF;

    IF NOT (
        v_alert.patient_id = v_caller_id
        OR public.can_caregiver_receive_alerts(v_alert.patient_id)
        OR public.is_admin()
    ) THEN
        RAISE EXCEPTION 'Not authorized to acknowledge this alert' USING ERRCODE = 'P0003';
    END IF;

    IF v_alert.status <> 'open' THEN
        RETURN NEXT v_alert;
        RETURN;
    END IF;

    RETURN QUERY
    UPDATE public.alerts
    SET status = 'acknowledged',
        acknowledged_by = v_caller_id,
        acknowledged_at = NOW()
    WHERE id = p_alert_id
    RETURNING *;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_sensor_alert(
    p_device_identifier TEXT,
    p_device_secret_hash TEXT,
    p_reading_id UUID,
    p_rule_key TEXT
)
RETURNS SETOF public.alerts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_device RECORD;
    v_reading public.sensor_readings%ROWTYPE;
    v_rule public.patient_alert_thresholds%ROWTYPE;
    v_observed NUMERIC(10, 2);
    v_breached BOOLEAN := FALSE;
    v_recent_exists BOOLEAN := FALSE;
    v_message TEXT;
BEGIN
    SELECT d.id, d.patient_id, d.is_active
    INTO v_device
    FROM public.sensor_devices AS d
    WHERE d.device_identifier = p_device_identifier
      AND d.device_secret_hash = p_device_secret_hash
    LIMIT 1;

    IF NOT FOUND OR NOT v_device.is_active THEN
        RAISE EXCEPTION 'Unauthorized or inactive device' USING ERRCODE = 'P0001';
    END IF;

    -- Verify reading exists and belongs to both the device's patient and the authenticated device
    SELECT * INTO v_reading
    FROM public.sensor_readings AS r
    WHERE r.id = p_reading_id
      AND r.patient_id = v_device.patient_id
      AND r.device_id = v_device.id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Reading does not belong to device patient or authenticated device' USING ERRCODE = 'P0002';
    END IF;

    -- Verify threshold rule exists for that patient, is active, and is clinician-approved
    SELECT * INTO v_rule
    FROM public.patient_alert_thresholds AS t
    WHERE t.patient_id = v_device.patient_id
      AND t.rule_key = p_rule_key
      AND t.is_active = TRUE
      AND t.clinician_approved = TRUE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Active clinician-approved threshold rule not found' USING ERRCODE = 'P0003';
    END IF;

    -- Derive observed value authoritatively from stored reading
    v_observed := CASE v_rule.metric
        WHEN 'heart_rate' THEN v_reading.heart_rate
        WHEN 'spo2' THEN v_reading.spo2
        WHEN 'body_temperature' THEN v_reading.body_temperature
        WHEN 'room_temperature' THEN v_reading.room_temperature
        WHEN 'humidity' THEN v_reading.humidity
        WHEN 'air_quality' THEN v_reading.air_quality
        ELSE NULL
    END;

    IF v_observed IS NULL THEN
        RETURN;
    END IF;

    v_breached := CASE v_rule.operator
        WHEN 'gt' THEN v_observed > v_rule.threshold_value
        WHEN 'gte' THEN v_observed >= v_rule.threshold_value
        WHEN 'lt' THEN v_observed < v_rule.threshold_value
        WHEN 'lte' THEN v_observed <= v_rule.threshold_value
        ELSE FALSE
    END;

    IF NOT v_breached THEN
        RETURN;
    END IF;

    -- Atomic transaction-level advisory lock prevents concurrent duplicate alerts
    PERFORM pg_advisory_xact_lock(
        hashtext(v_device.patient_id::text),
        hashtext(v_rule.rule_key)
    );

    IF v_rule.cooldown_seconds > 0 THEN
        SELECT EXISTS (
            SELECT 1
            FROM public.alerts AS a
            WHERE a.patient_id = v_device.patient_id
              AND a.rule_key = v_rule.rule_key
              AND a.triggered_at >= NOW() - make_interval(secs => v_rule.cooldown_seconds)
        ) INTO v_recent_exists;

        IF v_recent_exists THEN
            RETURN;
        END IF;
    END IF;

    v_message := format(
        '%s reading (%s) breached configured threshold (%s %s).',
        v_rule.metric,
        to_char(v_observed, 'FM999990.00'),
        v_rule.operator,
        to_char(v_rule.threshold_value, 'FM999990.00')
    );

    RETURN QUERY
    INSERT INTO public.alerts (
        patient_id,
        reading_id,
        rule_key,
        metric,
        observed_value,
        threshold_value,
        severity,
        status,
        message
    )
    VALUES (
        v_device.patient_id,
        v_reading.id,
        v_rule.rule_key,
        v_rule.metric,
        v_observed,
        v_rule.threshold_value,
        v_rule.severity,
        'open',
        v_message
    )
    RETURNING *;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_alert_recipients_for_device(
    p_device_identifier TEXT,
    p_device_secret_hash TEXT
)
RETURNS TABLE (
    recipient_id UUID,
    email TEXT,
    full_name TEXT,
    recipient_role TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_device RECORD;
BEGIN
    SELECT d.id, d.patient_id, d.is_active
    INTO v_device
    FROM public.sensor_devices AS d
    WHERE d.device_identifier = p_device_identifier
      AND d.device_secret_hash = p_device_secret_hash
    LIMIT 1;

    IF NOT FOUND OR NOT v_device.is_active THEN
        RAISE EXCEPTION 'Unauthorized or inactive device' USING ERRCODE = 'P0001';
    END IF;

    RETURN QUERY
    SELECT p.id, p.email, p.full_name, 'patient'::TEXT
    FROM public.profiles AS p
    WHERE p.id = v_device.patient_id
    UNION ALL
    SELECT cg.id, cg.email, cg.full_name, 'caregiver'::TEXT
    FROM public.caregiver_patient_links AS l
    JOIN public.profiles AS cg ON cg.id = l.caregiver_id
    WHERE l.patient_id = v_device.patient_id
      AND l.status = 'approved'
      AND l.receive_alerts = TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_alert_notification(
    p_device_identifier TEXT,
    p_device_secret_hash TEXT,
    p_alert_id UUID,
    p_recipient_id UUID,
    p_recipient_role TEXT,
    p_channel TEXT,
    p_delivery_status TEXT,
    p_detail TEXT
)
RETURNS SETOF public.alert_notifications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_device RECORD;
    v_alert_patient UUID;
    v_profile_role TEXT;
    v_caregiver_eligible BOOLEAN := FALSE;
BEGIN
    SELECT d.id, d.patient_id, d.is_active
    INTO v_device
    FROM public.sensor_devices AS d
    WHERE d.device_identifier = p_device_identifier
      AND d.device_secret_hash = p_device_secret_hash
    LIMIT 1;

    IF NOT FOUND OR NOT v_device.is_active THEN
        RAISE EXCEPTION 'Unauthorized or inactive device' USING ERRCODE = 'P0001';
    END IF;

    SELECT patient_id INTO v_alert_patient
    FROM public.alerts
    WHERE id = p_alert_id;

    IF v_alert_patient IS DISTINCT FROM v_device.patient_id THEN
        RAISE EXCEPTION 'Alert does not belong to device patient' USING ERRCODE = 'P0002';
    END IF;

    SELECT p.role INTO v_profile_role
    FROM public.profiles AS p
    WHERE p.id = p_recipient_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Recipient profile not found' USING ERRCODE = 'P0003';
    END IF;

    IF v_profile_role NOT IN ('patient', 'caregiver') OR v_profile_role IS DISTINCT FROM p_recipient_role THEN
        RAISE EXCEPTION 'Recipient role does not match profile role' USING ERRCODE = 'P0004';
    END IF;

    IF v_profile_role = 'patient' THEN
        IF p_recipient_id IS DISTINCT FROM v_device.patient_id THEN
            RAISE EXCEPTION 'Unauthorized patient recipient' USING ERRCODE = 'P0005';
        END IF;
    ELSE
        SELECT EXISTS (
            SELECT 1
            FROM public.caregiver_patient_links AS l
            WHERE l.patient_id = v_device.patient_id
              AND l.caregiver_id = p_recipient_id
              AND l.status = 'approved'
              AND l.receive_alerts = TRUE
        ) INTO v_caregiver_eligible;

        IF NOT v_caregiver_eligible THEN
            RAISE EXCEPTION 'Caregiver is not approved for alerts' USING ERRCODE = 'P0005';
        END IF;
    END IF;

    RETURN QUERY
    INSERT INTO public.alert_notifications (
        alert_id,
        recipient_id,
        recipient_role,
        channel,
        delivery_status,
        detail
    )
    VALUES (
        p_alert_id,
        p_recipient_id,
        p_recipient_role,
        p_channel,
        p_delivery_status,
        p_detail
    )
    RETURNING *;
END;
$$;

REVOKE ALL ON FUNCTION public.acknowledge_alert(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_active_alert_thresholds_for_device(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_sensor_alert(TEXT, TEXT, UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_alert_recipients_for_device(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_alert_notification(
    TEXT, TEXT, UUID, UUID, TEXT, TEXT, TEXT, TEXT
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.acknowledge_alert(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_alert_thresholds_for_device(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_sensor_alert(TEXT, TEXT, UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_alert_recipients_for_device(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_alert_notification(
    TEXT, TEXT, UUID, UUID, TEXT, TEXT, TEXT, TEXT
) TO anon, authenticated;
