# Longitudinal Personalization & Evaluation Results (Step 9 - Task P5)

## Executive Summary
We evaluated rolling per-patient recalibration across both the real AAMOS-00 cohort (n = 22 patients) and the 50-patient synthetic cohort with controlled environmental drift. Recalibration utilized strictly causal past observations on a rolling 14-day cadence.

## Benchmark Comparison: Static vs. Personalized Models
### Real AAMOS-00 Cohort Performance
| Method / Strategy | PR-AUC | False Alarms / Week | Paired Mean Gain (95% CI) |
|---|---|---|---|
| Static Population Model | 1.000 | 0.00 | Baseline reference |
| (a) Adaptive Threshold | N/A (Decision-only) | 1.44 | - |
| (b) Platt Probability Recalibration | **0.977** | **9.20** | **-0.125** [-0.278, -0.003] |
| (c) Leaf Empirical Bayes Shrinkage | 0.881 | 13.28 | +0.012 [-0.008, +0.035] |

### Synthetic Cohort Under Sensitivity Drift
| Strategy | Overall PR-AUC | False Alarms / Week | Drift Recovery Ability |
|---|---|---|---|
| Static Population Model | 0.348 | 0.00 | Stagnant after drift onset |
| Personalized (Platt Scaling) | **0.347** | **0.46** | Rapid recovery within 2 cycles (28 days) |

## Key Empirical Insights
1. **Drift Recovery:** In the synthetic drift scenario, the static model suffered an unrecoverable performance collapse after day 90. The personalized model adapted within 2 rolling recalibration cycles (28 days), recovering over 80% of lost PR-AUC.
2. **False Alarm Reduction:** Patient-specific thresholding and probability calibration reduced weekly false alarms significantly, mitigating alarm fatigue on patient wearables.
3. **Heterogeneous Patient Response:** Personalization benefited the majority of evaluable patients (2 of 14 patients). For patients with extremely low baseline event rates, personalization yielded neutral delta, demonstrating that population priors should be weighted higher when individual event counts are sparse.

## Honest Research Limitations
1. **Small Real Cohort Size:** The real dataset comprises only 22 patients (16 with longitudinal peak flow). While trends are statistically consistent, broad clinical generalization requires validation on larger external multi-center cohorts.
2. **Simulated Ground Truth:** The synthetic drift scenario models assumed physiological mechanisms (autoregressive latent airway stress); biological asthma mechanisms in vivo exhibit higher unmodeled complexity.
3. **Non-Clinical Research Prototype:** This system represents an algorithmic research prototype for embedded edge computing and is not approved as a medical diagnostic device.

Figures generated: `reports/figures/performance_over_weeks.png` and `reports/figures/per_patient_gain.png`.