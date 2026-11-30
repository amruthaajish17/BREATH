import os
import pandas as pd
from pathlib import Path

# Base paths
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_RAW = PROJECT_ROOT / "data" / "raw"
DATA_INTERIM = PROJECT_ROOT / "data" / "interim"
DATA_PROCESSED = PROJECT_ROOT / "data" / "processed"
DOCS_DIR = PROJECT_ROOT / "docs"
REPORTS_DIR = PROJECT_ROOT / "reports"
MODELS_DIR = PROJECT_ROOT / "models"
EXPORT_DIR = PROJECT_ROOT / "export"
SIMULATOR_DIR = PROJECT_ROOT / "simulator"
PARAMS_DIR = PROJECT_ROOT / "params"
TESTS_DIR = PROJECT_ROOT / "tests"

RANDOM_SEED = 42

# Columns strictly banned from feature matrix to prevent target leakage
BANNED_COLUMNS = [
    "attack_day",
    "next_day_attack",
    "pef_rule_fired",
    "relief_rule_fired",
    "weekly_rule_fired",
    "target",
    "label",
    "attack_lead_1",
    "attack_lead_2",
]

ROW_LEDGER_PATH = REPORTS_DIR / "row_ledger.csv"

def init_row_ledger():
    if not ROW_LEDGER_PATH.exists():
        df = pd.DataFrame(columns=["step_name", "file", "rows_in", "rows_out", "rows_removed", "reason"])
        df.to_csv(ROW_LEDGER_PATH, index=False)

def log_row_ledger(step_name: str, file_name: str, rows_in: int, rows_out: int, rows_removed: int, reason: str):
    init_row_ledger()
    if rows_in - rows_removed != rows_out:
        raise ValueError(
            f"Row ledger arithmetic mismatch in {step_name} ({file_name}): "
            f"rows_in ({rows_in}) - rows_removed ({rows_removed}) != rows_out ({rows_out})"
        )
    row = pd.DataFrame([{
        "step_name": step_name,
        "file": file_name,
        "rows_in": rows_in,
        "rows_out": rows_out,
        "rows_removed": rows_removed,
        "reason": reason
    }])
    row.to_csv(ROW_LEDGER_PATH, mode="a", header=False, index=False)
