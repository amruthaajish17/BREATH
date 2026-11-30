import pytest
import json
import numpy as np
import pandas as pd
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from config import EXPORT_DIR, REPORTS_DIR, DATA_PROCESSED
from export_edge import EDGE_FEATURES, CModelBinding, train_and_export_edge_model

def test_export_artifacts_exist():
    header_path = EXPORT_DIR / "risk_model.h"
    json_path = EXPORT_DIR / "feature_order.json"
    rep_path = REPORTS_DIR / "06_edge.md"
    
    assert header_path.exists(), "risk_model.h missing"
    assert json_path.exists(), "feature_order.json missing"
    assert rep_path.exists(), "06_edge.md missing"
    
    # Assert header has content and valid C keywords
    content = header_path.read_text(encoding="utf-8")
    assert "#include <stdint.h>" in content
    assert "risk_model_predict" in content
    assert "risk_model_predict_proba" in content

def test_feature_contract():
    json_path = EXPORT_DIR / "feature_order.json"
    with open(json_path, "r", encoding="utf-8") as f:
        contract = json.load(f)
    assert len(contract) == 12
    assert contract[0]["name"] == "hr_mean"
    assert contract[-1]["name"] == "total_steps"

def test_exported_c_binding_accuracy():
    df = pd.read_parquet(DATA_PROCESSED / "daily_features.parquet")
    feature_names = [f["name"] for f in EDGE_FEATURES]
    sample = df[feature_names].fillna(0.0).iloc[:500].values.astype(np.float32)
    
    # Re-run compact model binding
    from sklearn.ensemble import RandomForestClassifier
    clf = RandomForestClassifier(n_estimators=20, max_depth=6, random_state=42)
    clf.fit(sample, df["next_day_attack"].iloc[:500])
    
    binding = CModelBinding(clf.estimators_)
    c_preds = binding.predict(sample)
    sk_preds = clf.predict(sample)
    
    agreement = np.mean(c_preds == sk_preds)
    assert agreement > 0.85, f"C model prediction agreement too low: {agreement}"
