import pytest
from pathlib import Path
import sys

# Ensure src is importable
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from config import DATA_RAW, DOCS_DIR, REPORTS_DIR

def test_inventory_files_exist():
    assert DATA_RAW.exists()
    assert DOCS_DIR.exists()
    assert (REPORTS_DIR / "00_inventory.md").exists()
    
    expected_files = [
        "anonym_aamos00_dailyquestionnaire.csv",
        "anonym_aamos00_endquestionnaire.csv",
        "anonym_aamos00_environment.csv",
        "anonym_aamos00_patient_info.csv",
        "anonym_aamos00_peakflow.csv",
        "anonym_aamos00_smartinhaler.csv",
        "anonym_aamos00_smartwatch1.csv",
        "anonym_aamos00_smartwatch2.csv",
        "anonym_aamos00_smartwatch3.csv",
        "anonym_aamos00_weeklyquestionnaire.csv"
    ]
    for ef in expected_files:
        assert (DATA_RAW / ef).exists(), f"Missing file: {ef}"

def test_inventory_report_content():
    content = (REPORTS_DIR / "00_inventory.md").read_text(encoding="utf-8")
    assert "00_inventory.md" in str(REPORTS_DIR / "00_inventory.md")
    assert "smartwatch1" in content
    assert "smartwatch2" in content
    assert "smartwatch3" in content
    assert "Unique Patients" in content
