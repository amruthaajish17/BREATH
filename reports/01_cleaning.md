# Data Cleaning & Preprocessing Report (Step 1 - Task B3)

## Overview
Raw data files have been processed, sanitized, type-cast, and converted to columnar parquet files in `data/interim/`.

## Cleaning Actions Applied
- **Daily Questionnaire:**
  - Cast `daily_night_symp`, `daily_day_symp`, `daily_limit_activity` to boolean.
  - Parsed `daily_triggers` comma-delimited strings into discrete 0/1 binary columns `trigger_1` through `trigger_20` based on the official triggers specification.
  - Derived continuous midpoint estimate `relief_puffs_est` for categorical band codes: 0->0, 1->1.5, 3->3.5, 5->6.5, 9->10.5, 12->12.0.
  - Final rows: 1,583 (0 removed).

- **Weekly Questionnaire:**
  - Parsed visit lists in `weekly_doc`, `weekly_hospital`, `weekly_er` into visit counts and most recent day offsets.
  - Final rows: 324 (0 removed).

- **Peak Flow Spirometry:**
  - Separated 3 pre-study rows (`date < 0`) into `data/interim/pre_study/peakflow_pre_study.parquet`.
  - Decomposed `pefs` blow string (`'a|b|c'`) into 3 numeric columns `pef_1`, `pef_2`, and `pef_3`.
  - Flagged implausible blow values (`< 50` or `> 800` L/min) in `pef_implausible`.
  - Final study rows: 1,513.

- **Smart Inhaler:**
  - Separated 23 pre-study rows (`date < 0`) into `data/interim/pre_study/smartinhaler_pre_study.parquet`.
  - Separated 891 maintenance/preventer puff rows (`Fostair`) into `data/interim/smartinhaler_preventer.parquet`.
  - Retained genuine short-acting bronchodilator rescue puffs (`VENTOLIN`, `Salamol`, `Salbutamol Teva`) in `data/interim/smartinhaler.parquet`.
  - Final rescue puff rows: 1,990.

- **Environment Telemetry:**
  - Added boolean indicator flags `air_quality_missing` and `pollen_missing`.
  - Encoded pollen intensity ratings to ordinal values (Low=0, Moderate=1, High=2, Very High=3).
  - Final rows: 1,657 (0 removed).

- **Smartwatch Actigraphy:**
  - Merged `smartwatch1.csv`, `smartwatch2.csv`, and `smartwatch3.csv` (total 2,101,829 minute readings).
  - Mapped activity indices to categories using `miband_activity_lookup`.
  - Marked heart rate as invalid (`NaN`) during `not_worn` and `charging` intervals.
  - Aggregated minute-level readings to daily patient grain (`user_key`, `date`): mean/min/max HR, total steps, minutes of sleep, sedentary, walk, and running.
  - Final daily smartwatch rows: 1566.

## Data Quality & Audit Summary
All transformations and row drops are strictly audited and logged in `reports/row_ledger.csv`.
