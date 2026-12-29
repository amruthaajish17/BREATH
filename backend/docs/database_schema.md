# BREATH Database Schema Documentation (Phase 3 – Part 1)

This document describes the first three Supabase PostgreSQL tables defined in [`backend/supabase/migrations/001_phase3_core_tables.sql`](../supabase/migrations/001_phase3_core_tables.sql).

> **Note:** Creating a migration file locally does **not** automatically change your remote Supabase database. You must apply the SQL script in the Supabase Dashboard (see instructions below).

---

## 1. Tables Overview

### 1.1 `public.profiles`
Stores basic account metadata linked 1-to-1 with Supabase Auth (`auth.users`). **Passwords are never stored here**—Supabase Auth handles passwords and login tokens.

| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `UUID` | Primary key; foreign key referencing `auth.users(id) ON DELETE CASCADE` |
| `full_name` | `TEXT` | `NOT NULL`, must contain non-whitespace characters |
| `email` | `TEXT` | `NOT NULL`, `UNIQUE`, must contain non-whitespace characters |
| `role` | `TEXT` | `NOT NULL`, default `'patient'`; allowed values: `'patient'`, `'caregiver'`, `'admin'` (no doctor accounts) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, defaults to `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, auto-updated via trigger |

### 1.2 `public.patient_profiles`
Stores asthma-specific clinical baseline details for users whose `profiles.role` is `'patient'`.

| Column | Type | Constraints / Notes |
|---|---|---|
| `user_id` | `UUID` | Primary key; foreign key referencing `public.profiles(id) ON DELETE CASCADE` |
| `date_of_birth` | `DATE` | Optional; cannot be in the future (`<= CURRENT_DATE`) |
| `asthma_severity` | `TEXT` | Optional; allowed values: `'intermittent'`, `'mild'`, `'moderate'`, `'severe'` |
| `height` | `NUMERIC(5,2)` | Optional; centimeters (`> 0` and `<= 300`) |
| `personal_best_pef` | `NUMERIC(6,2)` | Optional; Peak Expiratory Flow in L/min (`> 0` and `<= 1000`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, defaults to `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, auto-updated via trigger |

### 1.3 `public.caregiver_patient_links`
Manages consent-based links between patients and caregivers.

| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `UUID` | Primary key (`gen_random_uuid()`) |
| `patient_id` | `UUID` | `NOT NULL`, references `public.profiles(id) ON DELETE CASCADE` |
| `caregiver_id` | `UUID` | `NOT NULL`, references `public.profiles(id) ON DELETE CASCADE` |
| `receive_alerts` | `BOOLEAN` | `NOT NULL`, default `TRUE` |
| `view_health_data` | `BOOLEAN` | `NOT NULL`, default `FALSE` (privacy-first until patient grants access) |
| `status` | `TEXT` | `NOT NULL`, default `'pending'`; allowed values: `'pending'`, `'approved'`, `'rejected'` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, defaults to `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, auto-updated via trigger |

**Integrity guards on `caregiver_patient_links`:**
- `UNIQUE (patient_id, caregiver_id)` prevents duplicate caregiver–patient pairs.
- `CHECK (patient_id <> caregiver_id)` prevents self-linking.
- Trigger `trg_validate_caregiver_link_roles` ensures `patient_id` has role `'patient'` and `caregiver_id` has role `'caregiver'`.

---

## 2. Table Relationships

```text
auth.users (Supabase Auth)
   │ 1
   │ (id)
   ▼ 1
public.profiles
   ├── 1 : 0..1 ──► public.patient_profiles (user_id -> profiles.id)
   └── 1 : N    ──► public.caregiver_patient_links
                      ├── patient_id   -> profiles.id (role = 'patient')
                      └── caregiver_id -> profiles.id (role = 'caregiver')
```

---

## 3. Row Level Security (RLS) Summary

RLS is enabled on all three tables:
- **Patients:** Can read/update only their own `profiles` and `patient_profiles`, and manage their own `caregiver_patient_links` (approve/reject requests and toggle `receive_alerts` / `view_health_data`).
- **Caregivers:** Can view their own profile and create `'pending'` link requests (`view_health_data = FALSE`). Can only read a patient's `patient_profiles` row when `status = 'approved'` **and** `view_health_data = TRUE`. Cannot modify patient clinical data or self-approve links.
- **Role escalation protection:** Normal users cannot set `role = 'admin'` on insert or change their own `role` on update.
- **Admins:** Handled via separate `FOR ALL` policies backed by the `public.is_admin()` `SECURITY DEFINER` function.

---

## 4. How to Apply This Migration in Supabase Dashboard

1. Log in to your **Supabase Dashboard** and open your **BREATH** project.
2. In the left sidebar, click **SQL Editor**.
3. Click **New query**.
4. Open [`backend/supabase/migrations/001_phase3_core_tables.sql`](../supabase/migrations/001_phase3_core_tables.sql), copy its entire contents, and paste it into the SQL Editor.
5. Click **Run** (or press `Ctrl + Enter`) and confirm it finishes with no errors.
6. Verify in the left sidebar under **Table Editor** (and **Authentication -> Policies**) that `profiles`, `patient_profiles`, and `caregiver_patient_links` appear with **RLS Enabled**.

---

## 5. Phase 4 Tables (`002_phase4_sensor_tables.sql`)

Apply [`backend/supabase/migrations/002_phase4_sensor_tables.sql`](../supabase/migrations/002_phase4_sensor_tables.sql) **after** `001_phase3_core_tables.sql`. Real-time ESP32 hardware telemetry is kept strictly separate from the AAMOS-00 research dataset.

### 5.1 `public.sensor_devices`
Stores registered ESP32 devices bound to a patient account (`role = 'patient'`).

| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `UUID` | Primary key (`gen_random_uuid()`) |
| `patient_id` | `UUID` | `NOT NULL`, references `public.profiles(id) ON DELETE CASCADE` |
| `device_name` | `TEXT` | `NOT NULL`, non-empty device label |
| `device_identifier` | `TEXT` | `NOT NULL`, `UNIQUE` hardware ID |
| `device_secret_hash` | `TEXT` | `NOT NULL`, 64-char SHA-256 hex digest (plaintext secret is never stored) |
| `is_active` | `BOOLEAN` | `NOT NULL`, default `TRUE` |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | Auto-managed timestamps |

### 5.2 `public.sensor_readings`
Stores real-time measurements from MAX30102 (`heart_rate`, `spo2`), DHT22 (`room_temperature`, `humidity`), MQ135 (`air_quality`), and body temperature.

| Column | Type | Valid Range / Notes |
|---|---|---|
| `id` | `UUID` | Primary key (`gen_random_uuid()`) |
| `device_id` | `UUID` | `NOT NULL`, references `public.sensor_devices(id) ON DELETE CASCADE` |
| `patient_id` | `UUID` | `NOT NULL`, references `public.profiles(id) ON DELETE CASCADE` |
| `heart_rate` | `NUMERIC(5,2)` | `25.0` to `250.0` BPM |
| `spo2` | `NUMERIC(5,2)` | `50.0` to `100.0` % |
| `body_temperature` | `NUMERIC(4,2)` | `30.0` to `45.0` °C |
| `room_temperature` | `NUMERIC(5,2)` | `-20.0` to `70.0` °C |
| `humidity` | `NUMERIC(5,2)` | `0.0` to `100.0` % |
| `air_quality` | `NUMERIC(8,2)` | `0.0` to `10000.0` |
| `recorded_at` | `TIMESTAMPTZ` | `NOT NULL`, timestamp from ESP32 |
| `received_at` | `TIMESTAMPTZ` | `NOT NULL`, server ingestion timestamp (`NOW()`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, defaults to `NOW()` |

### 5.3 Secure ESP32 RPC Functions
To authenticate devices and store readings without using a Supabase `service_role` key, migration `002` creates two `SECURITY DEFINER` RPCs:
- `public.authenticate_sensor_device(p_device_identifier, p_device_secret_hash)` — verifies the SHA-256 hash and returns safe device metadata (never `device_secret_hash`).
- `public.ingest_sensor_reading(...)` — atomically re-verifies the device credentials, active flag, and patient role before inserting into `sensor_readings`.

---

## 6. Phase 5 Tables (`003_phase5_alerts_tables.sql`)

Apply [`backend/supabase/migrations/003_phase5_alerts_tables.sql`](../supabase/migrations/003_phase5_alerts_tables.sql) **after** `001` and `002`.

### 6.1 `public.patient_alert_thresholds`
Stores patient-specific, clinician-approved alert rules (`metric`, `operator`, `threshold_value`, `severity`, `cooldown_seconds`, `is_active`, `clinician_approved`). Only rows with `is_active = TRUE AND clinician_approved = TRUE` are evaluated.

### 6.2 `public.alerts`
Stores threshold-triggered alerts (`severity` in `'low' | 'medium' | 'high' | 'critical'`, `status` in `'open' | 'acknowledged' | 'resolved'`, `acknowledged_by`, `acknowledged_at`, `triggered_at`). Cooldown deduplication prevents repeated alerts for the same `(patient_id, rule_key)` within `cooldown_seconds`.

### 6.3 `public.alert_notifications`
Records email and push notification attempts (`sent`, `skipped_unconfigured`, `failed`) for the patient and approved caregivers with `receive_alerts = TRUE`.
