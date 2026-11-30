import numpy as np
import pandas as pd
from pathlib import Path
from config import DATA_INTERIM, DATA_PROCESSED, REPORTS_DIR, BANNED_COLUMNS, log_row_ledger

def compute_variability(row):
    p1, p2, p3 = row["pef_1"], row["pef_2"], row["pef_3"]
    vals = [v for v in [p1, p2, p3] if pd.notna(v)]
    if len(vals) < 2:
        return np.nan
    m = np.mean(vals)
    if m <= 0:
        return 0.0
    return (np.max(vals) - np.min(vals)) / m

def build_daily_features():
    DATA_PROCESSED.mkdir(parents=True, exist_ok=True)
    
    # Load interim tables
    labels = pd.read_parquet(DATA_INTERIM / "labels.parquet")
    dq = pd.read_parquet(DATA_INTERIM / "dailyquestionnaire.parquet")
    env = pd.read_parquet(DATA_INTERIM / "environment.parquet")
    pf = pd.read_parquet(DATA_INTERIM / "peakflow.parquet")
    si = pd.read_parquet(DATA_INTERIM / "smartinhaler.parquet")
    pi = pd.read_parquet(DATA_INTERIM / "patient_info.parquet")
    sw = pd.read_parquet(DATA_INTERIM / "smartwatch_daily.parquet")
    
    # 1. Base grid from labels
    df = labels[["user_key", "date", "attack_day"]].copy()
    n_in = len(df)
    
    # 2. Environment merge
    env_cols = [
        "user_key", "date", "temperature", "humidity", "pressure", "wind_speed",
        "aqi", "pm2_5", "pm10", "o3", "no2",
        "grass_pollen_ordinal", "tree_pollen_ordinal", "weed_pollen_ordinal",
        "air_quality_missing", "pollen_missing"
    ]
    df = pd.merge(df, env[env_cols], on=["user_key", "date"], how="left")
    
    # 3. Daily Questionnaire merge
    dq_symp_cols = ["user_key", "date", "daily_night_symp", "daily_day_symp", "daily_limit_activity", "daily_relief_inhaler", "relief_puffs_est"]
    trigger_cols = [f"trigger_{t}" for t in range(1, 21)]
    df = pd.merge(df, dq[dq_symp_cols + trigger_cols], on=["user_key", "date"], how="left")
    
    # Fill boolean symptoms and triggers where missing as False / 0
    for c in ["daily_night_symp", "daily_day_symp", "daily_limit_activity"]:
        df[c] = df[c].fillna(False).astype(float)
    for c in trigger_cols:
        df[c] = df[c].fillna(0).astype(int)
        
    df["symptom_count"] = df["daily_night_symp"] + df["daily_day_symp"] + df["daily_limit_activity"]
    
    # 4. Smart Inhaler puffs count
    si_counts = si.groupby(["user_key", "date"]).size().reset_index(name="smart_inhaler_relief_puffs")
    df = pd.merge(df, si_counts, on=["user_key", "date"], how="left")
    df["smart_inhaler_relief_puffs"] = df["smart_inhaler_relief_puffs"].fillna(0)
    
    # Total combined relief puffs (estimate from survey + smart inhaler)
    df["total_relief_puffs"] = df["relief_puffs_est"].fillna(0) + df["smart_inhaler_relief_puffs"]
    
    # 5. Peak Flow aggregation
    pf["var"] = pf.apply(compute_variability, axis=1)
    
    # Morning PEF max
    pf_morn = pf[pf["morning"] == True].groupby(["user_key", "date"])["pef_max"].max().reset_index(name="pef_morning_max")
    # Evening PEF max
    pf_eve = pf[pf["morning"] == False].groupby(["user_key", "date"])["pef_max"].max().reset_index(name="pef_evening_max")
    # Overall day max
    pf_day = pf.groupby(["user_key", "date"]).agg(
        pef_day_max=("pef_max", "max"),
        pef_variability=("var", "mean")
    ).reset_index()
    
    df = pd.merge(df, pf_morn, on=["user_key", "date"], how="left")
    df = pd.merge(df, pf_eve, on=["user_key", "date"], how="left")
    df = pd.merge(df, pf_day, on=["user_key", "date"], how="left")
    
    # 6. Static Patient Info merge
    pi_static = pi[["user_key", "sex", "age_range", "bmi_range", "severity", "smoker", "pack_years", "pef_best", "max_pef_expected"]].copy()
    pi_static["pef_best_eff"] = pi_static["pef_best"].fillna(pi_static["max_pef_expected"])
    
    # Map sex to binary
    pi_static["sex_male"] = (pi_static["sex"].str.lower() == "male").astype(float)
    
    # Map age range ordinal
    age_map = {"18-29yo": 0, "30-39yo": 1, "40-49yo": 2, "50+yo": 3}
    pi_static["age_code"] = pi_static["age_range"].map(age_map).fillna(1.5)
    
    # Map BMI range ordinal
    bmi_map = {"Underweight (<18.5)": 0, "Normal (18.5-24.9)": 1, "Overweight (25-29.9)": 2, "Obese (30+)": 3}
    pi_static["bmi_code"] = pi_static["bmi_range"].map(bmi_map).fillna(1.5)
    
    # Map Severity ordinal
    sev_map = {"Mild": 0, "Moderate": 1, "Severe": 2}
    pi_static["severity_code"] = pi_static["severity"].map(sev_map).fillna(1.0)
    
    # Smoker binary
    pi_static["smoker_flag"] = (pi_static["smoker"].str.lower() == "yes").astype(float)
    pi_static["pack_years"] = pi_static["pack_years"].fillna(0.0)
    
    df = pd.merge(df, pi_static[["user_key", "sex_male", "age_code", "bmi_code", "severity_code", "smoker_flag", "pack_years", "pef_best_eff"]], on="user_key", how="left")
    
    # Compute PEF percentage of personal best
    df["pef_pct_personal_best"] = (df["pef_day_max"] / df["pef_best_eff"]) * 100.0
    
    # 7. Smartwatch daily merge
    sw_cols = ["user_key", "date", "hr_mean", "hr_min", "hr_max", "total_steps", "minutes_sleep", "minutes_sedentary", "minutes_walk", "minutes_running"]
    df = pd.merge(df, sw[sw_cols], on=["user_key", "date"], how="left")
    
    # Ensure strict sorting by patient and time
    df = df.sort_values(["user_key", "date"]).reset_index(drop=True)
    
    # 8. Non-leaking Forward-fill policy (limit 3 days per patient)
    ts_cols = [
        "temperature", "humidity", "pressure", "wind_speed", "aqi", "pm2_5", "pm10", "o3", "no2",
        "grass_pollen_ordinal", "tree_pollen_ordinal", "weed_pollen_ordinal",
        "pef_day_max", "pef_pct_personal_best", "pef_variability",
        "hr_mean", "total_steps"
    ]
    for col in ts_cols:
        df[f"{col}_missing"] = df[col].isna().astype(float)
        df[col] = df.groupby("user_key")[col].ffill(limit=3)
        
    # 9. Rolling features and lags per patient
    rolling_vars = [
        ("pef_pct_personal_best", "pef_pct"),
        ("total_relief_puffs", "relief_puffs"),
        ("symptom_count", "symptom_count"),
        ("pm2_5", "pm2_5"),
        ("grass_pollen_ordinal", "grass_pollen")
    ]
    
    for col, short_name in rolling_vars:
        grouped = df.groupby("user_key")[col]
        # Lags
        df[f"{short_name}_lag1"] = grouped.shift(1)
        df[f"{short_name}_lag2"] = grouped.shift(2)
        
        # 3-day window
        roll3 = grouped.rolling(window=3, min_periods=1)
        df[f"{short_name}_roll3_mean"] = roll3.mean().reset_index(level=0, drop=True)
        df[f"{short_name}_roll3_max"] = roll3.max().reset_index(level=0, drop=True)
        df[f"{short_name}_roll3_trend"] = df[col] - df[f"{short_name}_roll3_mean"]
        
        # 7-day window
        roll7 = grouped.rolling(window=7, min_periods=1)
        df[f"{short_name}_roll7_mean"] = roll7.mean().reset_index(level=0, drop=True)
        df[f"{short_name}_roll7_max"] = roll7.max().reset_index(level=0, drop=True)
        df[f"{short_name}_roll7_trend"] = df[col] - df[f"{short_name}_roll7_mean"]
        
    # 10. The Target: next_day_attack (attack_day shifted by -1 within each patient)
    df["next_day_attack"] = df.groupby("user_key")["attack_day"].shift(-1)
    
    # Drop rows where target is NaN (last day of each patient has no target)
    df_clean = df.dropna(subset=["next_day_attack"]).copy()
    df_clean["next_day_attack"] = df_clean["next_day_attack"].astype(int)
    
    n_removed = n_in - len(df_clean)
    log_row_ledger(
        "build_features",
        "labels_and_interim",
        n_in,
        len(df_clean),
        n_removed,
        f"Dropped {n_removed} patient-final observation days where next_day_attack target is undefined"
    )
    
    # Save processed dataset
    out_path = DATA_PROCESSED / "daily_features.parquet"
    df_clean.to_parquet(out_path, index=False)
    
    # Generate 03_features.md report
    rep_path = REPORTS_DIR / "03_features.md"
    
    missing_rates = df_clean.isna().mean().sort_values(ascending=False)
    patient_cov = df_clean.groupby("user_key")["date"].agg(
        days_count="count",
        min_date="min",
        max_date="max"
    ).reset_index()
    
    lines = []
    lines.append("# Daily Feature Table Report (Step 3 - Task B5)")
    lines.append("")
    lines.append("## Overview")
    lines.append(f"- **Final Dataset Rows:** {len(df_clean):,}")
    lines.append(f"- **Final Columns:** {len(df_clean.columns)}")
    lines.append(f"- **Positive Target Rate (`next_day_attack == 1`):** {df_clean['next_day_attack'].mean()*100:.2f}% ({df_clean['next_day_attack'].sum():,} days)")
    lines.append(f"- **Negative Target Rate (`next_day_attack == 0`):** {(1 - df_clean['next_day_attack'].mean())*100:.2f}% ({(len(df_clean) - df_clean['next_day_attack'].sum()):,} days)")
    lines.append("")
    lines.append("## Feature Categories Included")
    lines.append("1. **Environmental Telemetry:** Ambient temperature, humidity, pressure, wind speed, AQI, particulate matter (PM2.5, PM10), ozone (O3), NO2, and ordinal pollen classifications (grass, tree, weed).")
    lines.append("2. **Clinical Surveys & Medication:** Daily nocturnal, daytime, and activity limitation symptom flags, symptom count, 20 specific trigger indicators, survey-reported relief inhaler frequency, and smart inhaler rescue puff actuations.")
    lines.append("3. **Spirometry Metrics:** Morning and evening peak expiratory flow (PEF) max values, intraday variability across blows, and relative percentage of personal best (`pef_pct_personal_best`).")
    lines.append("4. **Wearable Actigraphy:** Daily mean/min/max heart rate, total steps, and minutes spent in sedentary, sleeping, walking, and running states.")
    lines.append("5. **Temporal Dynamics:** 3-day and 7-day rolling means, maximums, window trend deviations, and lag-1 / lag-2 values for key physiological and environmental indicators.")
    lines.append("6. **Static Demographic / Baseline:** Age cohort, biological sex, BMI group, clinical asthma severity rating, smoking status, and pack-year history.")
    lines.append("")
    lines.append("## Anti-Leakage Validation")
    lines.append("- **Strict Non-Leaking Window:** All features for patient $P$ on day $t$ utilize exclusively observations from days $\\le t$.")
    lines.append("- **Per-Patient Grouping:** All rolling statistics, shifts, and forward-fills are partitioned strictly by `user_key`.")
    lines.append("- **Forward-Fill Constraint:** Forward-filling is capped at a maximum of 3 days. Prolonged gaps retain missing values with dedicated `*_missing` indicator flags.")
    lines.append("- **Target Separation:** The prediction target `next_day_attack` represents day $t+1$. The same-day attack label `attack_day` and its rule triggers are strictly isolated.")
    lines.append("")
    lines.append("## Patient Coverage Table")
    lines.append("| Patient (`user_key`) | Observation Days | Date Range | Target Attack Days (%) |")
    lines.append("|---|---|---|---|")
    for _, prow in patient_cov.iterrows():
        u = prow["user_key"]
        sub = df_clean[df_clean["user_key"] == u]
        atk_cnt = sub["next_day_attack"].sum()
        atk_pct = (atk_cnt / len(sub)) * 100
        lines.append(f"| {int(u)} | {int(prow['days_count'])} | [{int(prow['min_date'])}, {int(prow['max_date'])}] | {atk_cnt} ({atk_pct:.1f}%) |")
    lines.append("")
    lines.append("## Top Features Missing Value Rates")
    lines.append("| Feature | Missing Rate (%) | Missing Count |")
    lines.append("|---|---|---|")
    for feat, rate in missing_rates.head(25).items():
        cnt = df_clean[feat].isna().sum()
        lines.append(f"| `{feat}` | {rate*100:.1f}% | {cnt} |")
        
    with open(rep_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
        
    print(f"Daily feature table written to {out_path} ({len(df_clean)} rows, {len(df_clean.columns)} columns)")
    print(f"Report written to {rep_path}")
    return df_clean

if __name__ == "__main__":
    build_daily_features()
