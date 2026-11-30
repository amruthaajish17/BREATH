import pytest
import joblib
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from config import MODELS_DIR, REPORTS_DIR

def test_model_artifact_integrity():
    model_path = MODELS_DIR / "rf_baseline.joblib"
    assert model_path.exists()
    artifact = joblib.load(model_path)
    
    assert "model" in artifact
    assert "imputer" in artifact
    assert "feature_cols" in artifact
    assert "metrics" in artifact
    assert len(artifact["feature_cols"]) > 50
    assert len(artifact["eligible_patients"]) == 18

def test_baseline_metrics_soundness():
    artifact = joblib.load(MODELS_DIR / "rf_baseline.joblib")
    metrics = artifact["metrics"]
    
    # Model PR-AUC must beat majority baseline (base rate)
    assert metrics["pr_auc"] > metrics["base_rate"]
    assert metrics["roc_auc"] > 0.50

def test_report_and_figures():
    assert (REPORTS_DIR / "04_baseline.md").exists()
    assert (REPORTS_DIR / "figures" / "calibration_plot.png").exists()
    content = (REPORTS_DIR / "04_baseline.md").read_text(encoding="utf-8")
    assert "Population Random Forest (LOPO)" in content
    assert "Persistence Heuristic" in content
    assert "Majority Class Baseline" in content
