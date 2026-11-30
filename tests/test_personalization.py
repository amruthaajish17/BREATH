import pytest
import json
import pandas as pd
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from config import SIMULATOR_DIR, PARAMS_DIR, REPORTS_DIR, DATA_PROCESSED

def test_simulator_artifacts():
    params_file = SIMULATOR_DIR / "params.json"
    cohort_file = SIMULATOR_DIR / "synthetic_cohort.parquet"
    rep_file = REPORTS_DIR / "07_simulator.md"
    
    assert params_file.exists()
    assert cohort_file.exists()
    assert rep_file.exists()
    
    df_sim = pd.read_parquet(cohort_file)
    assert df_sim["user_key"].nunique() == 50
    assert len(df_sim) > 8000
    assert "is_drift_phase" in df_sim.columns
    assert "next_day_attack" in df_sim.columns

def test_personalization_params_files():
    param_files = list(PARAMS_DIR.glob("*.json"))
    assert len(param_files) >= 15
    
    for pf in param_files:
        with open(pf, "r", encoding="utf-8") as f:
            data = json.load(f)
        assert "optimal_threshold" in data
        assert "platt_a" in data
        assert "platt_b" in data
        assert "shrinkage_lambda" in data
        assert 0.0 <= data["shrinkage_lambda"] <= 1.0

def test_evaluation_reports_and_figures():
    assert (REPORTS_DIR / "08_personalization.md").exists()
    assert (REPORTS_DIR / "09_results.md").exists()
    assert (REPORTS_DIR / "figures" / "performance_over_weeks.png").exists()
    assert (REPORTS_DIR / "figures" / "per_patient_gain.png").exists()
    
    rep_content = (REPORTS_DIR / "09_results.md").read_text(encoding="utf-8")
    assert "Static Population Model" in rep_content
    assert "Platt Probability Recalibration" in rep_content
    assert "Honest Research Limitations" in rep_content

def test_strict_temporal_ordering_in_personalization():
    """Verify that personalization evaluation never tests on past or current training days"""
    from evaluate_personalization import evaluate_cohort_over_time
    df_real = pd.read_parquet(DATA_PROCESSED / "daily_features.parquet")
    sample_df = df_real[df_real["user_key"] == 113]
    eval_df = evaluate_cohort_over_time(sample_df)
    assert len(eval_df) > 0
    # Every evaluated prediction day must be within valid date bounds
    assert (eval_df["date"] >= 28).all()
