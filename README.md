# BREATH: Early-Warning Asthma Attack Risk Model & Edge Personalization

BREATH is an end-to-end machine learning system for predicting next-day asthma exacerbation risk from ambulatory patient monitoring streams (spirometry, digital inhalers, wearable physiology, and local environmental metrics). The pipeline evaluates population-level modeling, local explainability, microcontroller deployment (ESP32), physiological simulation, and per-patient recalibration.

## Cohort & Dataset
This project utilizes the open **AAMOS-00** dataset (22 asthma patients monitored across longitudinal phase-2 ambulatory settings):
- **Reference**: Tsang et al., *A continuous ambulatory monitoring study of asthma patients (AAMOS-00)*, Scientific Data 10, 370 (2023). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Multimodal data streams:
  - Daily & weekly clinical questionnaires (symptoms, limitations, oral steroid escalation, medical visits).
  - Peak Expiratory Flow (PEF) spirometry measurements.
  - Smart inhaler actuation logs (differentiating preventer vs. short-acting beta-agonist relief puffs).
  - Micro-environmental monitoring (AQI, PM2.5, PM10, ozone, NO2, temperature, humidity, pollen counts).
  - Continuous smartwatch actigraphy (heart rate, step cadence, sleep, activity states).

## Architecture & Pipeline
1. **Ingestion & Data Sanitization** (`src/clean.py`):
   - Type coercion against data dictionary schemas.
   - Parsing multi-value clinical survey fields and trigger encoding.
   - Clinical filtering (relief bronchodilator selection, implausible PEF screening).
   - Strict temporal audit and row ledger logging (`reports/row_ledger.csv`).
2. **Clinical Attack Definition** (`src/labels.py`):
   - Multi-criterion composite exacerbation label (spirometric drops below 80% baseline, high rescue inhaler utilization, systemic steroid escalation/hospital admissions).
3. **Temporal Feature Engineering** (`src/features.py`):
   - Strict non-leaking feature windows (rolling 3-day and 7-day physiological trends, multi-day lag features).
   - Target separation: next-day prediction horizon ($t+1$).
4. **Population Baseline Model** (`src/train_baseline.py`):
   - Balanced Random Forest with Leave-One-Patient-Out (LOPO) cross-validation.
   - Rigorous benchmarking against majority-class and persistence heuristics.
5. **Model Explainability** (`src/explain.py`):
   - SHAP TreeExplainer for per-prediction physiological feature attribution and global impact analysis.
6. **Embedded Edge Export** (`src/export_edge.py`):
   - Quantized and pruned tree ensemble exported to C header format (`export/risk_model.h`) for ESP32 microcontroller runtime.
7. **Synthetic Patient Simulator** (`simulator/`):
   - Physiological patient simulation engine fitted on real cohort parameters with controlled environmental sensitivity drift.
8. **Per-Patient Recalibration** (`src/personalize.py`, `src/evaluate_personalization.py`):
   - Online threshold adaptation, isotonic calibration, and leaf-weight shrinkage using strictly causal past observations.

## Project Structure
```text
breath-ml/
├── data/
│   ├── raw/             # Original AAMOS-00 CSVs (read-only)
│   ├── interim/         # Cleaned parquet artifacts
│   └── processed/       # Model-ready feature tables
├── docs/                # Clinical data dictionary and schema documentation
├── src/                 # Data processing, modeling, and evaluation modules
├── models/              # Serialized model artifacts
├── export/              # ESP32 C headers and feature contracts
├── simulator/           # Synthetic cohort generator and physiological drift engine
├── params/              # Per-patient recalibration parameters
├── reports/             # Empirical findings, audit logs, and figure assets
└── tests/               # Unit, integrity, and anti-leakage test suites
```

## Setup & Execution
```bash
# Install dependencies
pip install -r requirements.txt

# Run data inventory
python src/inventory.py

# Execute test suite
pytest
```
