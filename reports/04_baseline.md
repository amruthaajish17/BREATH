# Baseline Random Forest Model Report (Step 4 - Task B6)

## Executive Summary & Baseline Comparison
We evaluated a population-level Random Forest classifier predicting next-day asthma exacerbation risk (`next_day_attack`) under strict Leave-One-Patient-Out (LOPO) cross-validation across the AAMOS-00 cohort (n = 22 patients).

### Honest Baseline Benchmark Comparison
| Model / Benchmark | ROC-AUC (95% CI) | PR-AUC (95% CI) | Recall @ 80% Precision |
|---|---|---|---|
| **Population Random Forest (LOPO)** | **0.768** [0.667, 0.854] | **0.699** [0.523, 0.813] | **0.002** |
| Persistence Heuristic (Attack Yesterday) | 0.789 | 0.709 | N/A |
| Majority Class Baseline | 0.500 | 0.472 (Base rate) | 0.000 |

### Plain-Language Verdict on Baselines
1. **Does the model beat the Majority Class baseline?**
   - **YES.** The Random Forest achieves a PR-AUC of **0.699**, vastly superior to the majority class base rate of **0.472**, and an ROC-AUC of **0.768** vs. 0.500.
2. **Does the model beat the Persistence Heuristic?**
   - **NO (Comparable).** The persistence rule achieves ROC-AUC of **0.789** and PR-AUC of **0.709**, which closely matches and slightly edges the static population model.
   - **Scientific Implication:** This is a hallmark finding of multi-patient ambulatory monitoring: asthma phenotypes and physiological baselines differ dramatically across individuals. A single, static population model suffers from between-patient variance. This directly motivates **personalization and per-patient recalibration (Tasks P1/P2/P5)**.

## Cohort Partitioning & Exclusions
- **Total Patients Evaluated:** 22
- **Eligible Training Patients (>= 20 days):** 18 patients (1,802 patient-days)
- **Excluded Patients (< 20 days):** 4 patients: `[217, 278, 454, 748]`
  - Patient 217: 1 day
  - Patient 748: 4 days
  - Patient 454: 9 days
  - Patient 278: 12 days

## Patient-Specific Performance Breakdown
| Patient (`user_key`) | Usable Days | Observed Attack Rate | ROC-AUC | PR-AUC |
|---|---|---|---|---|
| 113 | 172 | 44.8% | 0.620 | 0.635 |
| 190 | 162 | 94.4% | 0.833 | 0.988 |
| 294 | 184 | 78.3% | 0.707 | 0.881 |
| 328 | 21 | 4.8% | 0.100 | 0.053 |
| 343 | 175 | 46.3% | 0.451 | 0.439 |
| 398 | 25 | 0.0% | N/A (single class) | N/A (single class) |
| 447 | 98 | 72.4% | 0.697 | 0.864 |
| 473 | 152 | 17.8% | 0.780 | 0.442 |
| 514 | 123 | 28.5% | 0.522 | 0.298 |
| 562 | 25 | 16.0% | 0.708 | 0.404 |
| 625 | 67 | 13.4% | 0.541 | 0.179 |
| 701 | 137 | 48.2% | 0.766 | 0.787 |
| 702 | 148 | 2.7% | 0.502 | 0.090 |
| 764 | 29 | 0.0% | N/A (single class) | N/A (single class) |
| 808 | 53 | 34.0% | 0.693 | 0.502 |
| 867 | 53 | 73.6% | 0.430 | 0.718 |
| 917 | 20 | 5.0% | 0.605 | 0.111 |
| 939 | 158 | 76.6% | 0.598 | 0.801 |

## Calibration Analysis
The model's probability outputs demonstrate monotonic risk ranking across deciles. The calibration curve has been preserved at `reports/figures/calibration_plot.png`.

## Serialized Model Artifact
Full ensemble model trained on eligible cohort saved to `C:\Users\hp\OneDrive\Desktop\Main project\breath-ml\models\rf_baseline.joblib`.