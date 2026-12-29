# BREATH Backend API Additions

All routes below are under `/api/v1` and require a valid Supabase Auth Bearer token unless stated otherwise. Database row-level security remains enabled; API queries use a request-scoped client carrying the caller's JWT.

## Caregiver consent workflow

| Method | Route | Purpose |
|---|---|---|
| POST | `/caregivers/links` | Caregiver requests a link to a patient. The authenticated caregiver ID must match the payload. New requests are always `pending`, with health-data access disabled. |
| GET | `/caregivers/links` | Lists links involving the authenticated patient or caregiver. |
| PATCH | `/caregivers/links/{link_id}` | Patient approves/rejects a request and/or changes `receive_alerts` and `view_health_data`. |
| DELETE | `/caregivers/links/{link_id}` | Either participant can remove the link, subject to database RLS. |

Caregivers cannot approve their own requests or grant themselves health-data access. The existing migration's RLS policies enforce the patient-only update rule.

## Patient baseline

| Method | Route | Purpose |
|---|---|---|
| GET | `/patients/me/baseline` | Reads the authenticated patient's baseline. |
| PUT | `/patients/me/baseline` | Creates or updates date of birth, asthma severity, height (cm), and personal-best PEF (L/min). |

## Analytics and reports

| Method | Route | Purpose |
|---|---|---|
| GET | `/analytics/{patient_id}` | Descriptive count, average, minimum, and maximum for each available sensor metric. Optional `start_date` and `end_date` ISO-8601 filters. |
| GET | `/reports/{patient_id}/readings.csv` | Downloads authorized sensor readings as CSV. Optional date filters. |

Analytics and reports use the caller's JWT and are constrained by database RLS. Analytics are descriptive summaries only; they are not a diagnosis, asthma-attack prediction, or clinical risk score.

## Important deployment notes

- Apply migrations `001_phase3_core_tables.sql`, `002_phase4_sensor_tables.sql`, and `003_phase5_alerts_tables.sql` in order in the Supabase SQL Editor.
- Clinical alert thresholds are **never hard-coded**. Set `ALERT_EVALUATION_ENABLED=true` and add patient-specific rows with `clinician_approved = TRUE` in `public.patient_alert_thresholds` before clinical alerts will trigger.
- Notification providers (`SMTP_*` for email and `PUSH_WEBHOOK_URL` for push) remain safely unconfigured until real credentials are supplied; unconfigured attempts are recorded as `skipped_unconfigured`.

## Alert evaluation and notifications

| Method | Route | Purpose |
|---|---|---|
| GET | `/alerts` | Lists paginated alerts for the authenticated patient, or for `?patient_id=...` when called by an approved caregiver (`receive_alerts=true`) or admin. Optional `status` filter (`open`, `acknowledged`, `resolved`). |
| POST | `/alerts/{alert_id}/acknowledge` | Marks an open alert as `acknowledged` by the patient, approved caregiver (`receive_alerts=true`), or admin. |
| GET | `/alerts/notifications/me` | Lists email/push notification audit records (`sent`, `skipped_unconfigured`, `failed`) for the authenticated user. |
