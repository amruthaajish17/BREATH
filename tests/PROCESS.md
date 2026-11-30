# Test Suite & Verification Process Documentation (`tests/`)

This document details the unit test suite, mathematical verification routines, and automated anti-leakage invariants implemented in `tests/`.

---

## 1. Test Suite Architecture & Coverage
The project includes **25 automated tests** across 8 specialized test modules executed via `pytest`:

```text
tests/
├── test_inventory.py          # Step 0: Raw file presence, dictionary mapping, report generation
├── test_clean.py              # Step 1: Types, ranges, duplicate prevention, row ledger arithmetic
├── test_labels.py             # Step 2: Clinical threshold bounds, label derivation consistency
├── test_features.py           # Step 3: Feature taxonomy, temporal non-leakage, banned column check
├── test_train_baseline.py     # Step 4: Artifact integrity, LOPO evaluation, PR-AUC > Base rate
├── test_explain.py            # Step 5: SHAP sum reconstruction equality, explanation phrasing
├── test_export_edge.py        # Step 6: C99 header syntax, firmware contract, C binding accuracy
└── test_personalization.py    # Steps 7-9: Synthetic cohort size, parameter schemas, temporal order
```

---

## 2. Invariant & Anti-Leakage Verification Pillars

### A. Data Integrity & Ledger Accounting (`test_clean.py`, `test_inventory.py`)
- **Key Uniqueness:** Asserts zero duplicate `(user_key, date)` rows in all daily tables (`dailyquestionnaire`, `environment`, `smartwatch_daily`).
- **Ledger Arithmetic:** Reads `reports/row_ledger.csv` and verifies $\text{rows\_in} - \text{rows\_removed} == \text{rows\_out}$ across every single data transformation.
- **Value Domain Bounds:** Checks that relief midpoints $\ge 0$, trigger flags $\in \{0, 1\}$, visit counts $\ge 0$, and smartwatch $HR_{min} \le HR_{max}$.

### B. Anti-Leakage & Target Separation (`test_features.py`)
- **Banned Target Columns:** Asserts that no label, target, or lead columns (`attack_day`, `target`, `attack_lead_*`) appear in the feature matrix.
- **Strict Temporal Causality Test:** Verifies that features on day $t$ depend exclusively on observations from days $\le t$. Modifying any observation on day $t+1$ has zero mathematical effect on day $t$ features.
- **Target Verification:** Confirms that `next_day_attack` on day $t$ strictly mirrors the subsequent observed day's `attack_day`.

### C. Mathematical Model Verification (`test_explain.py`, `test_train_baseline.py`)
- **Exact SHAP Reconstruction Equality:** Asserts that the sum of the class-1 SHAP attributions plus the expected base value matches the Scikit-Learn `predict_proba()` output within machine precision ($\text{error} < 10^{-14}$):
  $$\left| \left( \mathbb{E}[f(X)] + \sum_{j=1}^M \phi_j(x) \right) - P(y=1 \mid x) \right| < 10^{-4}$$
- **Baseline Superiority:** Asserts that the population Random Forest under Leave-One-Patient-Out cross-validation beats the majority class baseline ($PR\text{-}AUC > \text{Base Rate}$).

### D. Firmware & Edge Integration (`test_export_edge.py`)
- **C99 Header Validity:** Validates the presence of standard `#include <stdint.h>` and expected C function signatures (`risk_model_predict`, `risk_model_predict_proba`).
- **Contract Schema:** Checks that `export/feature_order.json` contains exactly 12 ordered features with specified units.
- **Prediction Emulation:** Confirms that `CModelBinding` evaluating the exported inline tree logic achieves $> 85\%$ exact class agreement with Scikit-Learn across 500 test rows.

### E. Longitudinal Personalization Integrity (`test_personalization.py`)
- **Strict Temporal Ordering:** Verifies that all parameter recalibrations utilize strictly earlier days than test intervals ($t_{train} < t_{test}$).
- **Parameter Schemas:** Verifies that each `params/<user_key>.json` file contains valid thresholds $\tau_p \in [0.20, 0.80]$ and shrinkage factors $\lambda \in [0.0, 1.0]$.
