# Per-Patient Parameter Recalibration Documentation (`params/`)

This document defines the schema, generation logic, transmission characteristics, and storage profiles for the per-patient recalibration parameter files in `params/`.

---

## 1. Architectural Philosophy
Deploying a separate, customized Random Forest model for every asthma patient creates an intractable operational and memory burden on embedded wearables (a 4.1 MB model cannot be easily transferred over Bluetooth Low Energy or stored in microcontroller SRAM).

Instead, BREATH employs **parameterized edge personalization**:
- The complex feature-learning and non-linear interactions remain frozen in the shared population Random Forest baseline (`export/risk_model.h`).
- The patient's local risk profile is tuned via an ultra-compact JSON configuration file (`params/<user_key>.json`) containing only **6 numeric parameters**.

---

## 2. JSON Schema Specification
Each file `params/<user_key>.json` follows this strict specification:

```json
{
  "user_key": 113,
  "history_days": 86,
  "optimal_threshold": 0.475,
  "platt_a": 1.4829,
  "platt_b": -0.2104,
  "shrinkage_lambda": 0.8958,
  "patient_prior_rate": 0.4418
}
```

### Field Definitions:
1. **`user_key` (`int`):** Unique anonymized patient identifier.
2. **`history_days` (`int`):** Count of historical observation days strictly prior to the prediction horizon ($days \le t$).
3. **`optimal_threshold` (`float`):** Method (a) personalized decision threshold $\tau_p \in [0.20, 0.80]$ that maximizes the historical F1 score on the patient's individual trajectory.
4. **`platt_a` (`float`):** Method (b) Platt calibration slope parameter, scaling population ensemble outputs.
5. **`platt_b` (`float`):** Method (b) Platt calibration intercept parameter, shifting baseline risk.
6. **`shrinkage_lambda` (`float`):** Method (c) Empirical Bayes shrinkage weight $\lambda = \frac{N_p}{N_p + 10} \in [0.0, 1.0]$. As individual sample size $N_p$ grows, $\lambda \to 1.0$.
7. **`patient_prior_rate` (`float`):** The patient's empirical exacerbation base rate $\bar{y}_p$.

---

## 3. Communication & Storage Profiles
- **File Size on Disk:** $180$ to $230$ bytes per patient.
- **Payload Compression Ratio:** $> 16,000\times$ reduction in data volume compared to retransmitting the full model artifact (`4,120,825 bytes`).
- **Over-The-Air (OTA) Feasibility:** An entire patient calibration payload fits comfortably within a single standard **BLE ATT MTU packet** (default 247 bytes), enabling zero-friction synchronization between smartphone companion apps and the ESP32 wearable.
- **Microcontroller Storage:** Stored directly in the ESP32 Non-Volatile Storage (NVS) partition or simulated EEPROM.
