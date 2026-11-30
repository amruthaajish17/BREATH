# BREATH: Early-Warning Asthma Attack Risk Model & Edge Personalization

BREATH is a machine learning system for predicting next-day asthma exacerbation risk from multimodal ambulatory monitoring streams (spirometry, digital inhalers, wearable physiology, and micro-environmental telemetry). The platform bridges population-level risk modeling with embedded microcontroller inference and rolling per-patient recalibration.

## 1. General Tech Stack
- **Core Runtime:** Python 3.11+
- **Data Engineering & Formats:** Pandas, NumPy, PyArrow (Apache Parquet)
- **Machine Learning & Calibration:** Scikit-Learn (Random Forest, Logistic Regression, Isotonic Regression)
- **Model Explainability:** SHAP (TreeExplainer)
- **Embedded C Generation:** emlearn (C99 standalone inline tree ensemble)
- **Verification & Testing:** PyTest
- **Target Microcontroller Architecture:** Espressif ESP32-WROOM-32 (Xtensa 32-bit LX6)

## 2. Methodology & Approach
- **Cohort & Data Foundations:** Built on the open **AAMOS-00** dataset (Tsang et al., *Scientific Data*, 2023; CC BY 4.0), comprising 22 patients monitored longitudinally in ambulatory settings.
- **Strict Non-Leaking Temporal Windows:** Daily observations are strictly causal ($days \le t$). Feature transformations, rolling windows, and imputers are isolated to historical training intervals to eliminate future information leakage. Target is shifted to day $t+1$.
- **Population Baseline & Leave-One-Patient-Out (LOPO):** Evaluated across eligible patients with LOPO cross-validation and benchmarked against majority class and persistence heuristics.
- **Embedded Edge Inference:** Pruning and quantizing the ensemble to an ultra-lightweight C header (`risk_model.h`) suitable for real-time execution in ESP32 Flash/RAM constraints.
- **Physiological Simulation & Drift Adaptation:** A synthetic cohort generator with controlled environmental sensitivity drift evaluates longitudinal recovery and per-patient threshold adaptation versus a static population model.

## 3. High-Level Architecture
```text
Raw Ambulatory Telemetry
(Spirometry, Smart Inhalers, Smartwatch Actigraphy, Weather/AQI)
                          │
                          ▼
            [ Data Sanitization & Ingestion ]
                          │
                          ▼
            [ Clinical Attack Label Derivation ]
                          │
                          ▼
        [ Non-Leaking Temporal Feature Pipeline ]
                          │
        ┌─────────────────┴─────────────────┐
        ▼                                   ▼
 [ Population Baseline ]           [ Compact Edge Model ]
   (LOPO Cross-Val, SHAP)             (emlearn C Header -> ESP32)
        │
        ▼
 [ Longitudinal Evaluation ] ◄───── [ Synthetic Patient Simulator ]
 (Rolling Per-Patient Recalibration)     (Controlled Physiological Drift)
```

### Folder Architecture & Process Documentation
For granular, step-by-step implementation details, refer to the dedicated `PROCESS.md` in each respective folder:
- **`src/PROCESS.md`**: Core data processing, modeling, explanation, and recalibration pipelines.
- **`simulator/PROCESS.md`**: Cohort distribution fitting, environment resampling, and drift simulation mechanics.
- **`export/PROCESS.md`**: C header export, firmware contract, and memory utilization profiles.
- **`params/PROCESS.md`**: Per-patient calibration parameter schemas and OTA payload specifications.
- **`reports/PROCESS.md`**: Step-by-step reports index, audit ledger arithmetic, and figure artifacts.
- **`tests/PROCESS.md`**: Unit test architecture, invariant checks, and anti-leakage verification.

## 4. Setup & Implementation Overview
```bash
# Clone the repository
git clone https://github.com/amruthaajish17/BREATH.git
cd BREATH

# Install dependencies
pip install -r requirements.txt

# Run the complete test suite
pytest

# Execute the end-to-end pipeline
python src/inventory.py
python src/clean.py
python src/labels.py
python src/features.py
python src/train_baseline.py
python src/explain.py
python src/export_edge.py
python simulator/patient_simulator.py
python src/personalize.py
python src/evaluate_personalization.py
```
