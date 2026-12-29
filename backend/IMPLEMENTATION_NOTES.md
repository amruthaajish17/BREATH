Backend additions in this package
==================================

Phase 3–4 (Caregivers, Patient Baseline, Analytics & Reports):
- Consent-based caregiver link API: request, list (with explicit admin/patient/caregiver routing), patient approve/reject and permission updates, delete.
- Patient baseline API: read and upsert patient clinical baseline.
- Descriptive analytics API and CSV export: bounded by configurable `MAX_EXPORT_ROWS`, explicit patient/caregiver/admin authorization, and spreadsheet formula-injection sanitization.

Phase 5 (Alert Evaluation & Notification Foundation):
- Migration `003_phase5_alerts_tables.sql` adds `public.patient_alert_thresholds`, `public.alerts`, `public.alert_notifications`, `can_caregiver_receive_alerts()`, and `SECURITY DEFINER` RPCs (`get_active_alert_thresholds_for_device`, `create_sensor_alert`, `get_alert_recipients_for_device`, `record_alert_notification`, `acknowledge_alert`).
- Patient-specific, clinician-approved thresholds: `AlertService` and `create_sensor_alert()` evaluate incoming readings only against active, `clinician_approved = TRUE` rules for that patient; no medical thresholds are invented.
- Alert creation & cooldown deduplication: `create_sensor_alert()` verifies `reading_id` ownership (`r.id`, `r.patient_id`, `r.device_id`), derives values from stored records, and uses `pg_advisory_xact_lock` to prevent concurrent duplicate alerts within `cooldown_seconds`.
- Alert history & acknowledgement APIs: `GET /api/v1/alerts`, `POST /api/v1/alerts/{alert_id}/acknowledge` (via `acknowledge_alert` RPC with strict empty body), and `GET /api/v1/alerts/notifications/me`.
- Caregiver notification eligibility: only the patient and approved caregivers with `receive_alerts = TRUE` are notified.
- Notification provider interfaces: `EmailNotificationProvider` (SMTP) and `PushNotificationProvider` (HTTP webhook) record `skipped_unconfigured` when credentials are absent rather than claiming delivery succeeded.
- Default-disabled evaluation: `ALERT_EVALUATION_ENABLED` defaults to `false` until clinician-approved thresholds are configured.

Known limitations / not yet implemented:
- Missing clinician threshold-management API (thresholds must currently be inserted/approved in Supabase).
- Synchronous notification dispatch during `POST /api/v1/sensors/readings` (no background job queue yet).
- ML risk inference, SHAP explanations, or per-patient model personalization.
- Live Supabase/RLS execution of migration `003`, real ESP32 hardware testing, and real external SMTP/push delivery have not yet been verified.
