# Source Code Process Documentation (`src/`)

This document details the step-by-step logic, mathematical implementations, and processing pipelines contained within the `src/` directory.

---

## 1. `config.py` — Central Configuration & Anti-Leakage Ledger
- **Directory Paths:** Dynamically resolves absolute paths for raw data, interim parquets, processed tables, models, export assets, params, reports, and tests.
- **Random Seed:** Locked to `RANDOM_SEED = 42` for exact cohort and model reproducibility.
- **Banned Target Leakage Columns:** Defines `BANNED_COLUMNS = ['attack_day', 'next_day_attack', 'pef_rule_fired', 'relief_rule_fired', 'weekly_rule_fired', 'target', 'label', 'attack_lead_1', 'attack_lead_2']` to assert at runtime that no future or same-day target leakage exists in feature matrices.
- **Row Ledger Utility:** Implements `log_row_ledger(step_name, file_name, rows_in, rows_out, rows_removed, reason)`. Enforces strict row bookkeeping: `rows_in - rows_removed == rows_out`. Raises an immediate exception if arithmetic fails.

---

## 2. `inventory.py` — Step 0: Raw Data Audit & Inspection
- **Objective:** Verifies file presence, data dictionary mapping, user keys, and temporal boundaries before any transformations are applied.
- **Workflow:**
  1. Scans `data/raw/*.csv` against the expected file roster in `docs/aamos00_data_dictionary.xlsx`.
  2. Profiles row count, unique patient IDs (`user_key`), integer date ranges, null value frequencies, and `(user_key, date)` duplicate pairs.
  3. Outputs findings to `reports/00_inventory.md`. Confirms presence of all three smartwatch splits (`smartwatch1.csv`, `smartwatch2.csv`, `smartwatch3.csv`).

---

## 3. `clean.py` — Step 1: Data Ingestion & Sanitization (Task B3)
- **Objective:** Converts raw CSVs into structured, type-safe interim Parquet tables while strictly isolating non-study data.
- **Key Logic:**
  - `clean_daily_questionnaire()`: Casts symptom indicators to boolean; parses comma-separated trigger strings (e.g., `"5,9"`) into 20 discrete binary columns (`trigger_1` through `trigger_20`); maps categorical relief inhaler bands to clinical continuous midpoints (`0->0.0`, `1->1.5`, `3->3.5`, `5->6.5`, `9->10.5`, `12->12.0`).
  - `clean_weekly_questionnaire()`: Parses string lists of doctor, hospital, and ER visits (e.g., `"-1,-3"`) into visit counts and most recent day offsets.
  - `clean_peakflow()`: Segregates negative-date entries (`date < 0`) to `data/interim/pre_study/peakflow_pre_study.parquet`; parses pipe/comma-delimited blow strings into `pef_1`, `pef_2`, `pef_3`; flags implausible values (`< 50` or `> 800` L/min).
  - `clean_smartinhaler()`: Segregates negative-date rows; separates 891 maintenance inhaler actuations (`Fostair`) into `smartinhaler_preventer.parquet`; retains genuine rescue bronchodilators (`VENTOLIN`, `Salamol`, `Salbutamol Teva`) in `smartinhaler.parquet`.
  - `clean_environment()`: Encodes pollen classifications to ordinals (Low=0, Moderate=1, High=2, Very High=3); creates explicit boolean flags `air_quality_missing` and `pollen_missing`.
  - `clean_smartwatch()`: Concatenates `smartwatch1`, `2`, and `3` (2,101,829 minute rows); maps activity IDs via `miband_activity_lookup`; invalidates heart rate (`hr = NaN`) during `not_worn` and `charging` states; aggregates minute readings to daily patient grain (`user_key`, `date`): mean/min/max HR, total steps, minutes in sleep, sedentary, walking, and running states.
  - Outputs `reports/01_cleaning.md` and appends transformations to `reports/row_ledger.csv`.

---

## 4. `labels.py` — Step 2: Clinical Attack Label Derivation (Tasks B3/B5)
- **Objective:** Synthesizes an objective, clinically validated ground-truth asthma attack label (`attack_day`) from ambulatory streams.
- **Named Constants:**
  - `PEF_DROP_THRESHOLD = 0.80`: Lowest `pef_max` drops below 80% of patient personal best `pef_best` (fallback: 80% of `max_pef_expected`).
  - `DAILY_RELIEF_BAND_THRESHOLD = 5`: Survey relief band $\ge 5$ (indicative of $\ge 5$–$6$ puffs).
  - `SMART_INHALER_PUFF_THRESHOLD = 5`: Smart inhaler logs $\ge 5$ rescue puffs on that date.
  - `WEEKLY_LOOKBACK_DAYS = 7`: Acute care escalation retroactively marks the preceding 7 days.
  - `ORAL_STEROID_ESCALATION_VALUE = 3`: Weekly survey reports oral corticosteroids "more than usual".
- **Workflow:**
  1. Computes PEF drops, rescue medication surges, and weekly escalations across 1,850 patient-days.
  2. Sets `attack_day = 1` if any rule fires; stores boolean flags for each constituent trigger.
  3. Outputs `data/interim/labels.parquet` and comprehensive overlap breakdown in `reports/02_labels.md`.

---

## 5. `features.py` — Step 3: Non-Leaking Daily Feature Engineering (Task B5)
- **Objective:** Builds the master model-ready dataset (`data/processed/daily_features.parquet`) with strict temporal causality.
- **Workflow:**
  1. Merges environmental telemetry, daily questionnaires, smart inhaler counts, peak flow variability, static patient baseline demographics, and smartwatch daily summaries.
  2. Implements a bounded forward-fill policy capped at 3 days per patient (`ffill(limit=3)`) with explicit `*_missing` indicator columns.
  3. Generates rolling features per patient over 3-day and 7-day windows (mean, max, trend deviation from mean) alongside lag-1 and lag-2 features for `pef_pct_personal_best`, `total_relief_puffs`, `symptom_count`, `pm2_5`, and `grass_pollen_ordinal`.
  4. Assigns the target: `next_day_attack = attack_day.shift(-1)` within each patient. Drops the terminal day of each patient where the target is undefined, logging the drop in `row_ledger.csv`.
  5. Outputs `reports/03_features.md` with patient coverage tables and missing value rates.

---

## 6. `train_baseline.py` — Step 4: Population Baseline & LOPO Validation (Task B6)
- **Objective:** Trains and evaluates a population Random Forest classifier predicting next-day exacerbation.
- **Workflow:**
  1. Filters patients with $\ge 20$ usable observation days (18 eligible patients; excludes patients 217, 278, 454, 748).
  2. Evaluates via Leave-One-Patient-Out (LOPO) cross-validation across 18 folds.
  3. Strict fold isolation: `SimpleImputer(strategy='median')` is fitted exclusively on the 17 training patients in each fold, then applied to the held-out test patient.
  4. Benchmarks Random Forest against two reference baselines: Majority Class Predictor and Persistence Heuristic (predicting an attack when yesterday was an attack day).
  5. Computes ROC-AUC, PR-AUC, recall at 80% precision, 1,000-sample bootstrap 95% confidence intervals across patients, and calibration curves.
  6. Serializes the final trained model artifact to `models/rf_baseline.joblib` and writes `reports/04_baseline.md`.

---

## 7. `explain.py` — Step 5: SHAP Feature Attribution (Task P4)
- **Objective:** Provides quantitative feature attributions and natural language explanations for every prediction.
- **Workflow:**
  1. Instantiates `shap.TreeExplainer` on `models/rf_baseline.joblib`.
  2. Formulates clinical explanation phrases for top contributing features (e.g., `"PEF fell to 72.0% of personal best, raising next-day exacerbation risk"`).
  3. Computes global SHAP summary distributions across cohort samples, saving `reports/shap/shap_summary_plot.png`.
  4. Generates patient-specific attribution waterfall/bar charts for patients 113, 190, and 294.
  5. Formulates `reports/05_explainability.md`.

---

## 8. `export_edge.py` — Step 6: Embedded Microcontroller Export (Tasks E1/E2)
- **Objective:** Prunes and quantizes the baseline ensemble for real-time inference on an Espressif ESP32.
- **Workflow:**
  1. Subsets to 12 float features directly measurable or transmissible to an ESP32 wearable hub.
  2. Trains a constrained Random Forest (20 estimators, max depth 6).
  3. Converts using `emlearn` (`method='inline'`, `dtype='float'`) into freestanding C code saved to `export/risk_model.h`.
  4. Writes the formal firmware hand-off contract `export/feature_order.json`.
  5. Validates inference fidelity on 500 test vectors using `CModelBinding` and reports memory/RAM footprint in `reports/06_edge.md`.

---

## 9. `personalize.py` — Step 8: Per-Patient Recalibration Architecture (Tasks P1/P2)
- **Objective:** Adapts frozen population models to individual patient phenotypes using ultra-compact parameter files.
- **Three Mechanisms Implemented:**
  - **Method (a) — Adaptive Thresholding:** Dynamically tunes decision boundary $\tau_p \in [0.20, 0.80]$ on patient historical F1 scores.
  - **Method (b) — Platt Scaling:** Fits 2-parameter logistic regression $\sigma(a \cdot p + b)$ on patient historical probability distributions.
  - **Method (c) — Empirical Bayes Leaf Shrinkage:** Blends population predictions with the patient's prior event rate using sample size shrinkage weight $\lambda = \frac{N_p}{N_p + 10}$.
- **Payload:** Serializes individual configurations to `params/<user_key>.json` ($< 250$ bytes each, $> 16,000\times$ smaller than retransmitting a full model). Documents format in `reports/08_personalization.md`.

---

## 10. `evaluate_personalization.py` — Step 9: Longitudinal Evaluation (Task P5)
- **Objective:** Benchmarks static population models against rolling per-patient recalibration across real and synthetic cohorts.
- **Workflow:**
  1. Runs rolling causal evaluations over 14-day cycles (strictly testing on days $t+1 \dots t+14$ using parameters fitted on days $\le t$).
  2. Compares PR-AUC, false alarms per week, and paired bootstrap 95% confidence intervals per patient.
  3. Evaluates adaptation under synthetic environmental sensitivity drift (+50% sensitivity shock on day 90).
  4. Plots longitudinal recovery (`reports/figures/performance_over_weeks.png`) and per-patient gain distributions (`reports/figures/per_patient_gain.png`).
  5. Produces `reports/09_results.md` including honest research limitations.
