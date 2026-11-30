# Daily Feature Table Report (Step 3 - Task B5)

## Overview
- **Final Dataset Rows:** 1,828
- **Final Columns:** 123
- **Positive Target Rate (`next_day_attack == 1`):** 46.77% (855 days)
- **Negative Target Rate (`next_day_attack == 0`):** 53.23% (973 days)

## Feature Categories Included
1. **Environmental Telemetry:** Ambient temperature, humidity, pressure, wind speed, AQI, particulate matter (PM2.5, PM10), ozone (O3), NO2, and ordinal pollen classifications (grass, tree, weed).
2. **Clinical Surveys & Medication:** Daily nocturnal, daytime, and activity limitation symptom flags, symptom count, 20 specific trigger indicators, survey-reported relief inhaler frequency, and smart inhaler rescue puff actuations.
3. **Spirometry Metrics:** Morning and evening peak expiratory flow (PEF) max values, intraday variability across blows, and relative percentage of personal best (`pef_pct_personal_best`).
4. **Wearable Actigraphy:** Daily mean/min/max heart rate, total steps, and minutes spent in sedentary, sleeping, walking, and running states.
5. **Temporal Dynamics:** 3-day and 7-day rolling means, maximums, window trend deviations, and lag-1 / lag-2 values for key physiological and environmental indicators.
6. **Static Demographic / Baseline:** Age cohort, biological sex, BMI group, clinical asthma severity rating, smoking status, and pack-year history.

## Anti-Leakage Validation
- **Strict Non-Leaking Window:** All features for patient $P$ on day $t$ utilize exclusively observations from days $\le t$.
- **Per-Patient Grouping:** All rolling statistics, shifts, and forward-fills are partitioned strictly by `user_key`.
- **Forward-Fill Constraint:** Forward-filling is capped at a maximum of 3 days. Prolonged gaps retain missing values with dedicated `*_missing` indicator flags.
- **Target Separation:** The prediction target `next_day_attack` represents day $t+1$. The same-day attack label `attack_day` and its rule triggers are strictly isolated.

## Patient Coverage Table
| Patient (`user_key`) | Observation Days | Date Range | Target Attack Days (%) |
|---|---|---|---|
| 113 | 172 | [0, 181] | 77 (44.8%) |
| 190 | 162 | [0, 182] | 153 (94.4%) |
| 217 | 1 | [0, 0] | 0 (0.0%) |
| 278 | 12 | [0, 64] | 3 (25.0%) |
| 294 | 184 | [0, 183] | 144 (78.3%) |
| 328 | 21 | [0, 41] | 1 (4.8%) |
| 343 | 175 | [0, 182] | 81 (46.3%) |
| 398 | 25 | [0, 36] | 0 (0.0%) |
| 447 | 98 | [0, 103] | 71 (72.4%) |
| 454 | 9 | [0, 9] | 0 (0.0%) |
| 473 | 152 | [0, 183] | 27 (17.8%) |
| 514 | 123 | [1, 182] | 35 (28.5%) |
| 562 | 25 | [0, 37] | 4 (16.0%) |
| 625 | 67 | [0, 129] | 9 (13.4%) |
| 701 | 137 | [0, 160] | 66 (48.2%) |
| 702 | 148 | [0, 182] | 4 (2.7%) |
| 748 | 4 | [0, 4] | 1 (25.0%) |
| 764 | 29 | [0, 64] | 0 (0.0%) |
| 808 | 53 | [0, 154] | 18 (34.0%) |
| 867 | 53 | [0, 132] | 39 (73.6%) |
| 917 | 20 | [1, 44] | 1 (5.0%) |
| 939 | 158 | [1, 181] | 121 (76.6%) |

## Top Features Missing Value Rates
| Feature | Missing Rate (%) | Missing Count |
|---|---|---|
| `pef_evening_max` | 62.8% | 1148 |
| `pef_morning_max` | 55.4% | 1013 |
| `pef_variability` | 35.9% | 657 |
| `pef_pct_lag2` | 29.1% | 532 |
| `pef_pct_lag1` | 28.7% | 524 |
| `pef_day_max` | 28.2% | 515 |
| `pef_pct_personal_best` | 28.2% | 515 |
| `pef_pct_roll3_trend` | 28.2% | 515 |
| `pef_pct_roll7_trend` | 28.2% | 515 |
| `pef_pct_roll3_mean` | 26.4% | 482 |
| `pef_pct_roll3_max` | 26.4% | 482 |
| `hr_min` | 25.1% | 459 |
| `hr_max` | 25.1% | 459 |
| `minutes_sleep` | 24.5% | 448 |
| `minutes_running` | 24.5% | 448 |
| `minutes_walk` | 24.5% | 448 |
| `minutes_sedentary` | 24.5% | 448 |
| `pef_pct_roll7_mean` | 23.7% | 433 |
| `pef_pct_roll7_max` | 23.7% | 433 |
| `total_steps` | 19.3% | 353 |
| `hr_mean` | 19.3% | 353 |
| `daily_relief_inhaler` | 14.2% | 259 |
| `relief_puffs_est` | 14.2% | 259 |
| `air_quality_missing` | 10.2% | 187 |
| `pollen_missing` | 10.2% | 187 |