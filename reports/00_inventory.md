# Data Inventory Report (Step 0)

## Overview
Found 10 CSV files in `data/raw/`.
Data dictionary located: `aamos00_data_dictionary.xlsx` (Present).

## Missing Files Analysis
All expected files from the data dictionary (including `smartwatch1`, `smartwatch2`, and `smartwatch3`) are **present** in `data/raw/`.

## Detailed File Inventory

| File | Rows | Cols | Unique Patients (`user_key`) | Date Range | Duplicate (user_key, date) | Missing Value Columns |
|---|---|---|---|---|---|---|
| `anonym_aamos00_dailyquestionnaire.csv` | 1,583 | 8 | 22 | [0, 183] | 0 | `daily_limit_activity` (1), `daily_triggers` (11) |
| `anonym_aamos00_endquestionnaire.csv` | 14 | 58 | 14 | N/A (static) | N/A | `i_should_be_able_to_connect_with_my_healthcare_provider`... |
| `anonym_aamos00_environment.csv` | 1,657 | 21 | 22 | [0, 183] | 0 | `aqi` (5), `co` (5), `no` (5), `no2` (5), `o3` (5), `so2`... |
| `anonym_aamos00_patient_info.csv` | 22 | 28 | 22 | N/A (static) | N/A | `age_diagnosed_range` (1), `pef_best` (1), `n_inhalers` (... |
| `anonym_aamos00_peakflow.csv` | 1,516 | 6 | 16 | [-2, 183] | 417 | `pefs` (173) |
| `anonym_aamos00_smartinhaler.csv` | 2,904 | 4 | 17 | [-5, 184] | 2210 | None |
| `anonym_aamos00_smartwatch1.csv` | 1,000,000 | 7 | 9 | [-1, 183] | 999252 | `hr` (197760) |
| `anonym_aamos00_smartwatch2.csv` | 1,000,000 | 7 | 12 | [0, 183] | 999255 | `hr` (315687) |
| `anonym_aamos00_smartwatch3.csv` | 101,829 | 7 | 1 | [99, 178] | 101753 | `hr` (18281) |
| `anonym_aamos00_weeklyquestionnaire.csv` | 324 | 12 | 22 | [0, 183] | 0 | `weekly_night_symp` (176), `weekly_day_symp` (33), `weekl... |

## Detailed File Observations & Schema Notes
### `anonym_aamos00_dailyquestionnaire.csv`
- **Rows:** 1,583
- **Columns:** 8
- **Patients (`user_key`):** 22
- **Date Range:** [0, 183]
- **Duplicate `(user_key, date)` rows:** 0
- **Missing Value Details:**
  - `daily_limit_activity` (1)
  - `daily_triggers` (11)

### `anonym_aamos00_endquestionnaire.csv`
- **Rows:** 14
- **Columns:** 58
- **Patients (`user_key`):** 14
- **Date Range:** N/A (static)
- **Duplicate `(user_key, date)` rows:** N/A
- **Missing Value Details:**
  - `i_should_be_able_to_connect_with_my_healthcare_provider` (1)
  - `graphics_there_were_high_quality_resolution_of_graphics_used_for_buttons_icons_menus_and_content` (1)

### `anonym_aamos00_environment.csv`
- **Rows:** 1,657
- **Columns:** 21
- **Patients (`user_key`):** 22
- **Date Range:** [0, 183]
- **Duplicate `(user_key, date)` rows:** 0
- **Missing Value Details:**
  - `aqi` (5)
  - `co` (5)
  - `no` (5)
  - `no2` (5)
  - `o3` (5)
  - `so2` (5)
  - `pm2_5` (5)
  - `pm10` (5)
  - `nh3` (5)
  - `grass_pollen` (50)
  - `tree_pollen` (50)
  - `weed_pollen` (50)

### `anonym_aamos00_patient_info.csv`
- **Rows:** 22
- **Columns:** 28
- **Patients (`user_key`):** 22
- **Date Range:** N/A (static)
- **Duplicate `(user_key, date)` rows:** N/A
- **Missing Value Details:**
  - `age_diagnosed_range` (1)
  - `pef_best` (1)
  - `n_inhalers` (1)
  - `miband_start_date` (2)
  - `pef_start_date` (6)
  - `inhaler_start_date` (5)
  - `miband_end_date` (2)
  - `pef_end_date` (6)
  - `inhaler_end_date` (5)

### `anonym_aamos00_peakflow.csv`
- **Rows:** 1,516
- **Columns:** 6
- **Patients (`user_key`):** 16
- **Date Range:** [-2, 183]
- **Duplicate `(user_key, date)` rows:** 417
- **Missing Value Details:**
  - `pefs` (173)

### `anonym_aamos00_smartinhaler.csv`
- **Rows:** 2,904
- **Columns:** 4
- **Patients (`user_key`):** 17
- **Date Range:** [-5, 184]
- **Duplicate `(user_key, date)` rows:** 2210
- **Missing Value Details:**
  - None

### `anonym_aamos00_smartwatch1.csv`
- **Rows:** 1,000,000
- **Columns:** 7
- **Patients (`user_key`):** 9
- **Date Range:** [-1, 183]
- **Duplicate `(user_key, date)` rows:** 999252
- **Missing Value Details:**
  - `hr` (197760)

### `anonym_aamos00_smartwatch2.csv`
- **Rows:** 1,000,000
- **Columns:** 7
- **Patients (`user_key`):** 12
- **Date Range:** [0, 183]
- **Duplicate `(user_key, date)` rows:** 999255
- **Missing Value Details:**
  - `hr` (315687)

### `anonym_aamos00_smartwatch3.csv`
- **Rows:** 101,829
- **Columns:** 7
- **Patients (`user_key`):** 1
- **Date Range:** [99, 178]
- **Duplicate `(user_key, date)` rows:** 101753
- **Missing Value Details:**
  - `hr` (18281)

### `anonym_aamos00_weeklyquestionnaire.csv`
- **Rows:** 324
- **Columns:** 12
- **Patients (`user_key`):** 22
- **Date Range:** [0, 183]
- **Duplicate `(user_key, date)` rows:** 0
- **Missing Value Details:**
  - `weekly_night_symp` (176)
  - `weekly_day_symp` (33)
  - `weekly_limit_activity` (115)
  - `weekly_doc` (1)
  - `weekly_oral` (1)

## Key Observations & Checks for Subsequent Steps
1. **Smartwatch files:** `smartwatch1` (1,000,000 rows), `smartwatch2` (1,000,000 rows), and `smartwatch3` (101,829 rows) total 2,101,829 rows across patients.
2. **Negative dates:** Present in `peakflow` and `smartinhaler` before Phase 2 start date (e.g. baseline / pre-study testing). Must be preserved in `pre_study` data, not silently deleted.
3. **Multiple blows per day:** `peakflow` has multiple blows/measurements per day (indicated by morning/evening flags), leading to multiple rows per `(user_key, date)`. This is expected and will be summarized in cleaning and daily feature aggregation.
4. **Smart inhaler event grain:** `smartinhaler` is at puff-event level, so multiple puffs occur per day. Must aggregate to daily counts and distinguish preventer (Fostair) vs relief (Ventolin, Salamol, Salbutamol).
5. **No Data Cleaning Applied:** Raw data remains unaltered.