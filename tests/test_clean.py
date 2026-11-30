import pytest
import pandas as pd
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from config import DATA_INTERIM, REPORTS_DIR

def test_daily_outputs_no_duplicates():
    # Tables that represent daily grain per patient
    daily_tables = [
        "dailyquestionnaire.parquet",
        "environment.parquet",
        "smartwatch_daily.parquet"
    ]
    for table_name in daily_tables:
        path = DATA_INTERIM / table_name
        assert path.exists(), f"Missing table {table_name}"
        df = pd.read_parquet(path)
        assert "user_key" in df.columns and "date" in df.columns
        dups = df.duplicated(subset=["user_key", "date"]).sum()
        assert dups == 0, f"Duplicate (user_key, date) found in {table_name}: {dups}"

def test_parsed_values_ranges():
    # 1. Daily questionnaire
    df_dq = pd.read_parquet(DATA_INTERIM / "dailyquestionnaire.parquet")
    assert df_dq["daily_night_symp"].dtype == bool
    assert df_dq["daily_day_symp"].dtype == bool
    assert df_dq["daily_limit_activity"].dtype == bool
    assert (df_dq["relief_puffs_est"] >= 0).all()
    for t in range(1, 21):
        assert df_dq[f"trigger_{t}"].isin([0, 1]).all()
        
    # 2. Weekly questionnaire
    df_wq = pd.read_parquet(DATA_INTERIM / "weeklyquestionnaire.parquet")
    assert (df_wq["weekly_doc_count"] >= 0).all()
    assert (df_wq["weekly_hospital_count"] >= 0).all()
    assert (df_wq["weekly_er_count"] >= 0).all()
    
    # 3. Smart inhaler
    df_si = pd.read_parquet(DATA_INTERIM / "smartinhaler.parquet")
    assert not (df_si["name"].str.upper() == "FOSTAIR").any()
    assert (df_si["date"] >= 0).all()
    
    # 4. Smartwatch daily
    df_sw = pd.read_parquet(DATA_INTERIM / "smartwatch_daily.parquet")
    valid_hr = df_sw.dropna(subset=["hr_min", "hr_max"])
    assert (valid_hr["hr_min"] <= valid_hr["hr_max"]).all()
    assert (df_sw["total_steps"] >= 0).all()
    assert (df_sw["minutes_sleep"] >= 0).all()

def test_row_ledger_arithmetic():
    ledger_path = REPORTS_DIR / "row_ledger.csv"
    assert ledger_path.exists()
    df = pd.read_csv(ledger_path)
    assert len(df) > 0
    diff = df["rows_in"] - df["rows_removed"] - df["rows_out"]
    assert (diff == 0).all(), f"Row ledger arithmetic mismatch:\n{df[diff != 0]}"
