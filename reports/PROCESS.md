# Reports & Audit Process Documentation (`reports/`)

This document indexes all analytical reports, audit ledgers, and figure assets generated throughout the pipeline.

---

## 1. Audit Ledger (`reports/row_ledger.csv`)
Maintains strict, verifiable accounting of every filtering, cleaning, and aggregation step in the pipeline.

| Step Name | Source File | Rows In | Rows Out | Rows Removed | Verification Condition |
|---|---|---|---|---|---|
| `clean_dailyquestionnaire` | `dailyquestionnaire.csv` | 1,583 | 1,583 | 0 | $1583 - 0 = 1583$ |
| `clean_weeklyquestionnaire` | `weeklyquestionnaire.csv` | 324 | 324 | 0 | $324 - 0 = 324$ |
| `clean_peakflow` | `peakflow.csv` | 1,516 | 1,513 | 3 | Moved pre-study negative dates to `pre_study/` |
| `clean_smartinhaler` | `smartinhaler.csv` | 2,904 | 1,990 | 914 | 23 pre-study + 891 Fostair preventer puffs isolated |
| `clean_environment` | `environment.csv` | 1,657 | 1,657 | 0 | $1657 - 0 = 1657$ |
| `clean_patient_info` | `patient_info.csv` | 22 | 22 | 0 | Static demographics retained |
| `clean_endquestionnaire` | `endquestionnaire.csv` | 14 | 14 | 0 | Usability survey preserved |
| `clean_smartwatch_pre_study` | `smartwatch1-3.csv` | 2,101,829 | 2,101,759 | 70 | 70 pre-study minute rows isolated |
| `clean_smartwatch_daily_agg` | `smartwatch_minutes` | 2,101,759 | 1,566 | 2,100,193 | Aggregated to daily patient summaries |
| `define_labels` | `interim_tables` | 1,850 | 1,850 | 0 | Derived composite clinical attack label |
| `build_features` | `labels_and_interim` | 1,850 | 1,828 | 22 | Dropped terminal observation day per patient |

---

## 2. Technical Reports Index
- **`00_inventory.md`:** Initial file inventory, row counts, unique `user_key` counts, and validation against the official data dictionary.
- **`01_cleaning.md`:** Data cleaning actions, trigger string parsing (1–20), continuous relief inhaler midpoints, and invalid heart rate masking.
- **`02_labels.md` / `label_rules.md`:** Clinical exacerbation rules, threshold constants, and empirical overlap analysis.
- **`03_features.md`:** Feature taxonomy (123 features), forward-fill boundaries ($\le 3$ days), missing indicators, and patient coverage tables.
- **`04_baseline.md`:** Leave-One-Patient-Out (LOPO) evaluation of the population Random Forest versus Majority Class and Persistence baselines.
- **`05_explainability.md`:** Global SHAP feature importances and patient-specific clinical attribution case studies.
- **`06_edge.md`:** Embedded C export specifications, firmware contract, Flash/RAM footprint on ESP32, and 500-vector verification.
- **`07_simulator.md`:** Synthetic patient cohort generation, parameter distribution fitting, and empirical statistical overlap tables.
- **`08_personalization.md`:** Recalibration architecture, parameter schemas, and $16,000\times$ storage compression analysis.
- **`09_results.md`:** Longitudinal evaluation over rolling 14-day cycles, synthetic drift recovery analysis, false alarm reductions, and research limitations.

---

## 3. Visualizations & Figures Index (`reports/figures/` and `reports/shap/`)
1. **`figures/calibration_plot.png`:** Reliability calibration curve of population Random Forest probabilities versus observed fraction of exacerbation days.
2. **`figures/performance_over_weeks.png`:** Longitudinal trajectory of weekly PR-AUC in the synthetic drift scenario, illustrating the post-day-90 collapse of the static model and rapid recovery of the personalized model.
3. **`figures/per_patient_gain.png`:** Waterfall chart showing paired PR-AUC improvement ($\Delta = \text{Personalized} - \text{Static}$) for each patient in the real cohort.
4. **`shap/shap_summary_plot.png`:** Beeswarm summary plot displaying the distribution and directionality of the top 15 risk drivers across the cohort.
5. **`shap/patient_<id>_explanation.png`:** Individual feature attribution bar plots for patients 113, 190, and 294.
