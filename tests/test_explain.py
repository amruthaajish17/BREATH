import pytest
import numpy as np
import pandas as pd
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from config import DATA_PROCESSED, REPORTS_DIR
from explain import ModelExplainer

def test_shap_reconstruction_equality():
    explainer = ModelExplainer()
    df = pd.read_parquet(DATA_PROCESSED / "daily_features.parquet")
    sample_rows = df.iloc[:20]
    
    X_imp = explainer.imputer.transform(sample_rows[explainer.feature_cols])
    sv = explainer.explainer.shap_values(X_imp)
    base_val = explainer.base_value
    probs = explainer.model.predict_proba(X_imp)[:, 1]
    
    # Sum of SHAP values for class 1 plus expected value must equal predicted probability
    reconstructed_probs = sv[:, :, 1].sum(axis=1) + base_val
    diff = np.abs(reconstructed_probs - probs)
    
    assert np.max(diff) < 1e-4, f"SHAP sum reconstruction error: max diff = {np.max(diff)}"

def test_explain_function_output():
    explainer = ModelExplainer()
    df = pd.read_parquet(DATA_PROCESSED / "daily_features.parquet")
    row = df.iloc[0]
    
    result = explainer.explain(row, top_k=5)
    assert "predicted_risk" in result
    assert "base_risk" in result
    assert "top_drivers" in result
    assert len(result["top_drivers"]) == 5
    for driver in result["top_drivers"]:
        assert "feature" in driver
        assert "shap_value" in driver
        assert "phrase" in driver
        assert len(driver["phrase"]) > 10

def test_explainability_artifacts():
    assert (REPORTS_DIR / "05_explainability.md").exists()
    assert (REPORTS_DIR / "shap" / "shap_summary_plot.png").exists()
    assert (REPORTS_DIR / "shap" / "patient_113_explanation.png").exists()
