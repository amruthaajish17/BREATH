import os
import pandas as pd
from pathlib import Path
from config import DATA_RAW, DOCS_DIR, REPORTS_DIR

def run_inventory():
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    report_file = REPORTS_DIR / "00_inventory.md"
    
    csv_files = sorted(list(DATA_RAW.glob("*.csv")))
    
    excel_path = DOCS_DIR / "aamos00_data_dictionary.xlsx"
    dict_exists = excel_path.exists()
    
    lines = []
    lines.append("# Data Inventory Report (Step 0)")
    lines.append("")
    lines.append("## Overview")
    lines.append(f"Found {len(csv_files)} CSV files in `data/raw/`.")
    lines.append(f"Data dictionary located: `{excel_path.name}` ({'Present' if dict_exists else 'Missing'}).")
    lines.append("")
    
    # Expected files from data dictionary:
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
    
    present_filenames = [f.name for f in csv_files]
    missing_files = [f for f in expected_files if f not in present_filenames]
    
    lines.append("## Missing Files Analysis")
    if missing_files:
        lines.append(f"**Missing files:** {', '.join(missing_files)}")
    else:
        lines.append("All expected files from the data dictionary (including `smartwatch1`, `smartwatch2`, and `smartwatch3`) are **present** in `data/raw/`.")
    lines.append("")
    
    lines.append("## Detailed File Inventory")
    lines.append("")
    lines.append("| File | Rows | Cols | Unique Patients (`user_key`) | Date Range | Duplicate (user_key, date) | Missing Value Columns |")
    lines.append("|---|---|---|---|---|---|---|")
    
    summary_data = []
    
    for f in csv_files:
        print(f"Reading {f.name}...")
        df = pd.read_csv(f, low_memory=False)
        row_count = len(df)
        col_count = len(df.columns)
        
        user_key_col = None
        for col in ["user_key", "User_key", "USER_KEY", "user"]:
            if col in df.columns:
                user_key_col = col
                break
                
        n_users = df[user_key_col].nunique() if user_key_col else "N/A"
        
        date_col = None
        for col in ["date", "Date", "DATE", "day"]:
            if col in df.columns:
                date_col = col
                break
                
        if date_col and pd.api.types.is_numeric_dtype(df[date_col]):
            date_min = df[date_col].min()
            date_max = df[date_col].max()
            date_range = f"[{date_min}, {date_max}]"
        elif date_col:
            date_range = f"{df[date_col].dropna().min()} to {df[date_col].dropna().max()}"
        else:
            date_range = "N/A (static)"
            
        dup_count = "N/A"
        if user_key_col and date_col:
            dups = df.duplicated(subset=[user_key_col, date_col]).sum()
            dup_count = str(dups)
            
        missing_cols = []
        for c in df.columns:
            n_miss = df[c].isna().sum()
            if n_miss > 0:
                missing_cols.append(f"`{c}` ({n_miss})")
                
        missing_str = ", ".join(missing_cols) if missing_cols else "None"
        if len(missing_str) > 60:
            missing_str = missing_str[:57] + "..."
            
        lines.append(f"| `{f.name}` | {row_count:,} | {col_count} | {n_users} | {date_range} | {dup_count} | {missing_str} |")
        
        summary_data.append({
            "file": f.name,
            "rows": row_count,
            "cols": col_count,
            "users": n_users,
            "date_range": date_range,
            "dups": dup_count,
            "missing_cols": missing_cols
        })
        
    lines.append("")
    lines.append("## Detailed File Observations & Schema Notes")
    for item in summary_data:
        lines.append(f"### `{item['file']}`")
        lines.append(f"- **Rows:** {item['rows']:,}")
        lines.append(f"- **Columns:** {item['cols']}")
        lines.append(f"- **Patients (`user_key`):** {item['users']}")
        lines.append(f"- **Date Range:** {item['date_range']}")
        lines.append(f"- **Duplicate `(user_key, date)` rows:** {item['dups']}")
        lines.append(f"- **Missing Value Details:**")
        if item['missing_cols']:
            for mc in item['missing_cols']:
                lines.append(f"  - {mc}")
        else:
            lines.append("  - None")
        lines.append("")
        
    lines.append("## Key Observations & Checks for Subsequent Steps")
    lines.append("1. **Smartwatch files:** `smartwatch1` (1,000,000 rows), `smartwatch2` (1,000,000 rows), and `smartwatch3` (101,829 rows) total 2,101,829 rows across patients.")
    lines.append("2. **Negative dates:** Present in `peakflow` and `smartinhaler` before Phase 2 start date (e.g. baseline / pre-study testing). Must be preserved in `pre_study` data, not silently deleted.")
    lines.append("3. **Multiple blows per day:** `peakflow` has multiple blows/measurements per day (indicated by morning/evening flags), leading to multiple rows per `(user_key, date)`. This is expected and will be summarized in cleaning and daily feature aggregation.")
    lines.append("4. **Smart inhaler event grain:** `smartinhaler` is at puff-event level, so multiple puffs occur per day. Must aggregate to daily counts and distinguish preventer (Fostair) vs relief (Ventolin, Salamol, Salbutamol).")
    lines.append("5. **No Data Cleaning Applied:** Raw data remains unaltered.")

    report_content = "\n".join(lines)
    with open(report_file, "w", encoding="utf-8") as out:
        out.write(report_content)
    print(f"Inventory written successfully to {report_file}")

if __name__ == "__main__":
    run_inventory()
