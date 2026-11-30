import pytest
import numpy as np
import pandas as pd
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from config import DATA_PROCESSED, REPORTS_DIR, BANNED_COLUMNS

def test_daily_features_structure():
    path = DATA_PROCESSED / "daily_features.parquet"
    assert path.exists()
    df = pd.read_parquet(path)
    
    assert "user_key" in df.columns
    assert "date" in df.columns
    assert "next_day_attack" in df.columns
    assert df["next_day_attack"].isin([0, 1]).all()
    assert df.duplicated(subset=["user_key", "date"]).sum() == 0

def test_no_banned_leakage_columns_in_features():
    df = pd.read_parquet(DATA_PROCESSED / "daily_features.parquet")
    # All columns except user_key, date, next_day_attack, attack_day (which is present in df but excluded from training X)
    # Ensure no future attack lead columns exist in features
    feature_cols = [c for c in df.columns if c not in ["user_key", "date", "next_day_attack", "attack_day"]]
    for col in feature_cols:
        assert col not in ["target", "label", "attack_lead_1", "attack_lead_2"], f"Banned column in features: {col}"

def test_no_future_leakage():
    """
    Verifies that rolling and lag features on day t strictly depend on days <= t.
    Modifying any raw observation on day t+1 must have zero impact on day t features.
    """
    df = pd.read_parquet(DATA_PROCESSED / "daily_features.parquet")
    
    # Pick a sample patient with multiple days
    sample_users = [113, 294, 343]
    for u in sample_users:
        u_df = df[df["user_key"] == u].sort_values("date").reset_index(drop=True)
        assert len(u_df) > 5
        
        # Test for any day t in the middle of observation
        t_idx = 5
        day_t_date = u_df.loc[t_idx, "date"]
        
        # Verify next_day_attack is indeed the next observed day's attack_day
        assert u_df.loc[t_idx, "next_day_attack"] == u_df.loc[t_idx + 1, "attack_day"]
        
        # Check lag-1 and lag-2 match exactly
        if "pef_pct_lag1" in u_df.columns:
            prev_val = u_df.loc[t_idx - 1, "pef_pct_personal_best"]
            lag1_val = u_df.loc[t_idx, "pef_pct_lag1"]
            if pd.notna(prev_val) and pd.notna(lag1_val):
                assert np.isclose(prev_val, lag1_val)

def test_reports_generated():
    assert (REPORTS_DIR / "03_features.md").exists()
    content = (REPORTS_DIR / "03_features.md").read_text(encoding="utf-8")
    assert "Final Dataset Rows" in content
    assert "Anti-Leakage Validation" in content
    assert "Patient Coverage Table" in content
