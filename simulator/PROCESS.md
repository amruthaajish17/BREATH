# Synthetic Patient Simulator Process Documentation (`simulator/`)

This document details the physiological modeling, parameter fitting, environmental resampling, and controlled drift mechanics implemented in the `simulator/` package.

---

## 1. Overview & Research Goal (Task B4)
Real ambulatory clinical datasets (such as AAMOS-00 with 22 patients) are inherently constrained in size and contain unobserved confounders. The synthetic patient simulator solves two critical research challenges:
1. **Ground-Truth Evaluation:** Provides an objective, uncorrupted synthetic ground-truth of true exacerbation days to mathematically evaluate per-patient recalibration.
2. **Longitudinal Drift Stress-Testing:** Simulates seasonal or clinical phenotype shifts (e.g., sudden increases in airway hyper-responsiveness to particulate matter or pollen) to measure how quickly personalized algorithms adapt compared to a static population model.

---

## 2. Parameter Distribution Fitting (`params.json`)
The simulator fits parametric distributions directly from the empirical distributions of the 22 real AAMOS-00 patients in `data/processed/daily_features.parquet`:

- **PEF Personal Best ($PEF_{best}$):** Normal distribution ($\mu = 469.8$ L/min, $\sigma = 80.0$, bounded in $[325.0, 650.0]$).
- **Resting Heart Rate ($HR_{rest}$):** Normal distribution ($\mu = 82.2$ bpm, $\sigma = 5.6$, bounded in $[72.0, 91.0]$).
- **Daily Relief Puffs:** Log-normal / Poisson mixture ($\mu = 2.44$, $\sigma = 2.39$).
- **Baseline Attack Propensity:** Normal distribution ($\mu = 0.32$, $\sigma = 0.15$, bounded in $[0.05, 0.75]$).
- **Environmental Sensitivities:** Calibrated weights for PM2.5 exposure ($w_{pm25} = 0.035$), pollen exposure ($w_{pollen} = 0.18$), and ambient cold temperature shock ($w_{temp} = 0.045$).

The fitted parameter payload is saved to `simulator/params.json`.

---

## 3. Cohort Generation Mechanics (`generate_synthetic_cohort`)
- **Cohort Scale:** 50 unique synthetic patients (`user_key` 1001 to 1050) evaluated over 180 continuous observation days (8,950 patient-days).
- **Environmental Resampling:** Rather than generating synthetic weather noise, daily environmental rows (temperature, relative humidity, pressure, PM2.5, AQI, and pollen ordinals) are resampled with replacement from real AAMOS-00 measurements in `data/interim/environment.parquet`.
- **Autoregressive Airway Inflammation State:**
  For patient $i$ on day $d$, latent airway inflammation $S_{i,d}$ evolves via a first-order autoregressive process:
  $$S_{i,d} = 0.55 \cdot S_{i,d-1} + 0.45 \cdot E_{i,d} + \epsilon_d$$
  where $\epsilon_d \sim \mathcal{N}(0, 0.25^2)$ and $E_{i,d}$ is the cumulative environmental stress:
  $$E_{i,d} = \text{mult}_d \cdot \left[ s_{i,pm} \frac{PM_{2.5}}{15} + s_{i,pol} \cdot \text{Pollen} + s_{i,temp} \frac{\max(0, 15 - T)}{5} \right]$$

---

## 4. Controlled Physiological Drift
- **Drift Onset:** Day 90 (`drift_day = 90`).
- **Mechanism:** On day 90, the environmental multiplier shifts from $\text{mult}_d = 1.0$ to $\text{mult}_d = 1.50$ (+50% sensitivity shock).
- **Effect:** Simulates seasonal allergy surge or patient disease progression. A binary indicator `is_drift_phase` tracks pre-drift ($d < 90$) versus post-drift ($d \ge 90$) intervals.

---

## 5. Exacerbation Events & Signal Generation
- **Attack Probability:** $P(\text{attack}_{i,d}) = \sigma\left(S_{i,d} - (1.2 - \text{propensity}_i)\right)$.
- **During Exacerbation Days:**
  - PEF drops sharply: $PEF_{\%} \sim \mathcal{N}(70.0\%, 7.0\%)$, clamped to $[45\%, 79\%]$.
  - Relief inhaler actuations surge: $\text{Puffs} \sim \text{Poisson}(5.5)$, clamped to $[3, 14]$.
  - Mean heart rate rises: $HR \sim HR_{rest} + \mathcal{N}(8.0, 3.0)$ bpm.
  - Active symptoms increase: $2$ or $3$ symptoms logged.
- **During Stable Days:**
  - PEF remains preserved: $PEF_{\%} \sim \mathcal{N}(92.0\%, 5.0\%)$, clamped to $[80\%, 105\%]$.
  - Low rescue usage: $\text{Puffs} \sim \text{Poisson}(1.2)$, clamped to $[0, 4]$.
  - Resting heart rate: $HR \sim HR_{rest} + \mathcal{N}(0.0, 3.0)$ bpm.
- **Target Assignment:** Sets `next_day_attack = attack_day.shift(-1)` per patient. Terminal days are dropped and the cohort is saved to `simulator/synthetic_cohort.parquet`.
