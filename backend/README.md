# BREATH Backend

FastAPI backend for **BREATH (Biometric Real-time Early Asthma Threat Handler)**. It uses Supabase Auth and PostgreSQL with request-scoped user JWTs and Row Level Security (RLS).

## Run locally

```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env  # Windows PowerShell: Copy-Item .env.example .env
python -m uvicorn app.main:app --reload
```

Configure `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in `.env`. Never put a Supabase service-role key in this application configuration. Interactive API documentation is available at `/docs`.

## Database setup

Apply migrations in order in the Supabase SQL Editor:

1. `supabase/migrations/001_phase3_core_tables.sql`
2. `supabase/migrations/002_phase4_sensor_tables.sql`

See `docs/database_schema.md` for tables and RLS policies and `docs/backend_api.md` for the API additions in this package.

## API areas

- Health check: `/api/v1/health`
- Profile provisioning and management: `/api/v1/profiles`
- Patient baseline: `/api/v1/patients/me/baseline`
- Sensor device registration and readings: `/api/v1/sensors`
- Consent-based caregiver links: `/api/v1/caregivers/links`
- Descriptive analytics: `/api/v1/analytics/{patient_id}`
- CSV reports: `/api/v1/reports/{patient_id}/readings.csv`

All user endpoints require a Supabase Auth Bearer token. Sensor ingestion uses the registered device identifier and one-time device secret headers. RLS is relied on for data isolation and caregiver consent enforcement.

## Safety and integration boundaries

The analytics endpoints return descriptive statistics only. They do not diagnose asthma, predict an attack, or replace medical advice. No clinical alert thresholds have been invented; thresholds must be approved and configured by the project team before automated medical alerts are enabled. Email/push delivery, ML inference/personalization, and live ESP32-to-cloud verification require separate integrations and validation.
