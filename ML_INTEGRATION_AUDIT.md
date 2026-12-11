# BREATH ML Repository Integration Audit

**Repository Inspected:** `https://github.com/amruthaajish17/BREATH` (cloned to `ml-repo/`)

## 1. Compact Model Feature Contract (`export/feature_order.json` & `export/risk_model.h`)
The exported `emlearn` C header (`risk_model.h`) expects a 12-element `float` vector in the exact order below:
1. `hr_mean` (`bpm`) — Daily mean heart rate
2. `hr_min` (`bpm`) — Daily minimum heart rate
3. `hr_max` (`bpm`) — Daily maximum heart rate
4. `temperature` (`degC`) — Ambient temperature
5. `humidity` (`percent`) — Relative humidity
6. `pressure` (`hPa`) — Barometric pressure
7. `pm2_5` (`ug/m3`) — Fine particulate matter
8. `aqi` (`index (1-5)`) — Air Quality Index
9. `pef_pct_personal_best` (`percent`) — PEF as % of personal best
10. `pef_pct_roll3_mean` (`percent`) — 3-day rolling mean PEF %
11. `total_relief_puffs` (`count`) — Daily relief inhaler puff count
12. `total_steps` (`count`) — Daily step count

## 2. Separation of Risk Types
- **Immediate Physiological Monitoring & Safety Alerts:** Driven by live wearable SpO2, heart rate, and respiratory rate thresholds. Independent of the next-day ML model.
- **Next-Day ML Risk Prediction:** Estimates next-day exacerbation risk from daily aggregated features (`pef_pct_personal_best`, `pef_pct_roll3_mean`, `total_relief_puffs`, `hr_*`, `pm2_5`, `aqi`, `pressure`, `total_steps`). Never described as predicting an imminent attack within minutes.
- **Hardware-Retained Signals:** SpO2, respiratory rate, and VOC are retained for physiological monitoring and environmental context, and are explicitly documented as **not** inputs to the 12-feature compact model.

## 3. Gaps & Integration Plan
1. **Service Layer & Contracts (`src/ml/contracts.ts`):** Define strict TypeScript interfaces for the 12-feature compact vector, daily features, next-day risk predictions, model explanations, patient calibration parameters, alert events, and patient-reported observations.
2. **Respiratory Journal (`src/features/patient/RespiratoryJournal.tsx`):** Add peak flow (PEF L/min), personal best PEF, rescue inhaler puffs, symptoms, and suspected triggers, with explicit separation between manual journal entries and digital spirometer/inhaler measurements.
3. **Risk Engine & Personalisation (`src/features/patient/RiskEnginePage.tsx`):** Display active population model, historical observation count, calibration state, supported recalibration method, parameter version, and sync status without exposing editable technical thresholds to ordinary patients.
4. **Reviewer Dashboard (`src/features/evaluation/EvaluationView.tsx`) & Watch Simulator (`src/features/watch/WatchSimulator.tsx`):** Distinguish research results, synthetic experiments, demo data, and deployed monitoring; align watch simulator with the 12-feature compact model contract and independent physiological safety alerts.
