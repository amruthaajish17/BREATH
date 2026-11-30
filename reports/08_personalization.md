# Per-Patient Recalibration Architecture Report (Step 8 - Tasks P1/P2)

## Objective & Personalization Philosophy
Asthma is an intrinsically heterogeneous disease: baseline peak expiratory flow, rescue medication frequency, and symptom thresholds differ widely across individuals. Instead of deploying an unmanageable full model per patient, we retain a frozen, shared population model and adapt a **compact per-patient parameter set** ($< 250$ bytes).

## Three Evaluated Personalization Mechanisms
1. **Method (a) - Adaptive Decision Threshold:** Dynamically shifts the classification decision boundary $\tau_p \in [0.20, 0.80]$ based on the patient's empirical F1 utility on historical observations.
2. **Method (b) - Platt Scaling Probability Recalibration:** Maps population ensemble probabilities through a 2-parameter logistic transformation $\sigma(a \cdot p + b)$ to correct patient-specific over/under-confidence.
3. **Method (c) - Empirical Bayes Leaf Shrinkage:** Blends the population prediction with the patient's individual prior risk via shrinkage factor $\lambda = \frac{N_p}{N_p + 10}$.

## Parameter Footprint vs. Full Model
| Model Artifact | Storage Footprint | Transmission / BLE Payload | Memory Type |
|---|---|---|---|
| **Population Model (`rf_baseline.joblib`)** | **3.93 MB** (4,120,825 bytes) | Unfeasible for edge transmission | Flash / Host Storage |
| **Per-Patient Parameters (`params/<user_key>.json`)** | **225.8 bytes** | 1 BLE packet (< 256 bytes) | ESP32 EEPROM / NVS |
| **Footprint Reduction** | **18,252× smaller** | Instantaneous Over-The-Air Sync | - |

## Schema of `params/<user_key>.json`
```json
{
  "user_key": 939,
  "history_days": 79,
  "optimal_threshold": 0.275,
  "platt_a": 3.7452900571092584,
  "platt_b": -0.9716986505039417,
  "shrinkage_lambda": 0.8876404494382022,
  "patient_prior_rate": 0.8481012658227848
}
```

## Strict Temporal Audit
All parameter recalibrations operate strictly causally: observations on day $t$ utilize only history $\le t$. Future data leakage is impossible by construction.