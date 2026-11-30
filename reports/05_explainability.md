# Model Explainability & Feature Attribution Report (Step 5 - Task P4)

## Overview
To ensure safety, transparency, and clinical interpretability, the baseline Random Forest is equipped with SHAP (SHapley Additive exPlanations) via `shap.TreeExplainer`. Every prediction provides quantitative feature contributions alongside natural language clinical rationale.

## Global Risk Drivers
Across the AAMOS-00 cohort, the top physiological and environmental drivers pushing next-day asthma exacerbation risk are:
1. **Recent PEF Dynamics (`pef_pct_personal_best`, `pef_pct_roll3_mean`, `pef_pct_trend`):** Drops below personal best are the strongest physiological indicators of acute bronchoconstriction.
2. **Rescue Bronchodilator Escalation (`total_relief_puffs`, `relief_puffs_roll7_mean`):** Clusters of increased short-acting beta-agonist usage herald deteriorating airway control.
3. **Symptom Burdens (`symptom_count`, `daily_night_symp`):** Nocturnal awakenings and daytime activity limitation provide immediate subjective confirmation of loss of asthma control.
4. **Environmental Exposures (`pm2_5`, `grass_pollen_ordinal`, `temperature`):** Elevated particulate matter and pollen surges act as environmental triggers amplifying patient airway hyper-responsiveness.
5. **Autonomic & Physical Indicators (`hr_mean`, `total_steps`):** Elevated resting heart rate correlates with systemic physiological strain and heightened respiratory workload.

Global SHAP summary distribution visual is saved to `reports/shap/shap_summary_plot.png`.

## Patient-Specific Case Studies
### Patient 113 (Day 0)
- **True Next-Day Outcome:** Asthma Attack Day
- **Model Predicted Risk:** 88.0% (Base cohort rate: 50.0%)
- **Top 5 Contributing Clinical Drivers:**
  - ▲ **Relief inhaler use was 14.5 puffs, increasing predicted attack risk** (SHAP: `+0.064`, Value: `14.50`)
  - ▲ **Relief inhaler use was 14.5 puffs, increasing predicted attack risk** (SHAP: `+0.051`, Value: `14.50`)
  - ▲ **Relief inhaler use was 14.5 puffs, increasing predicted attack risk** (SHAP: `+0.048`, Value: `14.50`)
  - ▲ **Relief inhaler use was 14.5 puffs, increasing predicted attack risk** (SHAP: `+0.040`, Value: `14.50`)
  - ▲ **Relief inhaler use was 14.5 puffs, increasing predicted attack risk** (SHAP: `+0.035`, Value: `14.50`)

### Patient 190 (Day 5)
- **True Next-Day Outcome:** Asthma Attack Day
- **Model Predicted Risk:** 69.0% (Base cohort rate: 50.0%)
- **Top 5 Contributing Clinical Drivers:**
  - ▲ **Age code was 3.00, increasing risk attribution by 0.035** (SHAP: `+0.035`, Value: `3.00`)
  - ▲ **Active symptoms logged: 2.0, increasing risk score** (SHAP: `+0.030`, Value: `2.00`)
  - ▲ **Active symptoms logged: 2.0, increasing risk score** (SHAP: `+0.029`, Value: `2.00`)
  - ▲ **Daily limit activity was 1.00, increasing risk attribution by 0.021** (SHAP: `+0.021`, Value: `1.00`)
  - ▼ **Pef day max was 406.00, reducing risk attribution by 0.020** (SHAP: `-0.020`, Value: `406.00`)

### Patient 294 (Day 2)
- **True Next-Day Outcome:** Asthma Attack Day
- **Model Predicted Risk:** 80.0% (Base cohort rate: 50.0%)
- **Top 5 Contributing Clinical Drivers:**
  - ▲ **Active symptoms logged: 2.7, increasing risk score** (SHAP: `+0.032`, Value: `2.67`)
  - ▲ **Relief inhaler use was 2.5 puffs, increasing predicted attack risk** (SHAP: `+0.027`, Value: `2.50`)
  - ▲ **Active symptoms logged: 2.7, increasing risk score** (SHAP: `+0.026`, Value: `2.67`)
  - ▲ **Active symptoms logged: 3.0, increasing risk score** (SHAP: `+0.025`, Value: `3.00`)
  - ▲ **Age code was 3.00, increasing risk attribution by 0.024** (SHAP: `+0.024`, Value: `3.00`)
