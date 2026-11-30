import pytest
import pandas as pd
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from config import DATA_INTERIM, REPORTS_DIR
from labels import PEF_DROP_THRESHOLD, DAILY_RELIEF_BAND_THRESHOLD, SMART_INHALER_PUFF_THRESHOLD

def test_label_threshold_constants():
    assert 0.0 < PEF_DROP_THRESHOLD < 1.0
    assert DAILY_RELIEF_BAND_THRESHOLD > 0
    assert SMART_INHALER_PUFF_THRESHOLD > 0

def test_labels_file_integrity():
    path = DATA_INTERIM / "labels.parquet"
    assert path.exists()
    df = pd.read_parquet(path)
    
    assert "user_key" in df.columns
    assert "date" in df.columns
    assert "attack_day" in df.columns
    assert df.duplicated(subset=["user_key", "date"]).sum() == 0
    assert df["attack_day"].isin([0, 1]).all()
    
    # Assert attack_day logical consistency with constituent rules
    expected_attack = (df["pef_rule_fired"] | df["relief_rule_fired"] | df["weekly_rule_fired"]).astype(int)
    assert (df["attack_day"] == expected_attack).all()

def test_reports_generated():
    assert (REPORTS_DIR / "02_labels.md").exists()
    content = (REPORTS_DIR / "02_labels.md").read_text(encoding="utf-8")
    assert "Total Evaluated Patient-Days" in content
    assert "Rule Overlap Matrix" in content
    assert "Patient-Level Attack Rates" in content
