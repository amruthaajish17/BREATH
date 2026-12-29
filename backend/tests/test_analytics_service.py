from datetime import datetime, timezone
from uuid import uuid4

from fastapi import HTTPException
import pytest

from app.services.analytics_service import (
    AnalyticsService,
    build_readings_csv,
    sanitize_csv_cell,
)

class FakeRepository:
    def __init__(self):
        self.calls = 0
    def get_readings_for_patient(self, patient_id, start_date=None, end_date=None, limit=50, offset=0):
        self.calls += 1
        rows = [
            {"heart_rate": 70, "spo2": 98, "humidity": 40},
            {"heart_rate": 90, "spo2": None, "humidity": 60},
        ] if offset == 0 else []
        return rows, 2

def test_summarize_calculates_descriptive_metrics_and_empty_metrics():
    service = AnalyticsService(FakeRepository())
    patient_id = uuid4()
    result = service.summarize(patient_id)
    assert result.patient_id == patient_id
    assert result.total_readings == 2
    assert result.metrics["heart_rate"].average == 80
    assert result.metrics["heart_rate"].minimum == 70
    assert result.metrics["heart_rate"].maximum == 90
    assert result.metrics["spo2"].count == 1
    assert result.metrics["body_temperature"].average is None
    assert "not a medical diagnosis" in result.note


def test_analytics_enforces_max_rows_limit():
    class LargeRepository:
        def get_readings_for_patient(self, patient_id, start_date=None, end_date=None, limit=50, offset=0):
            return [{"heart_rate": 75}], 500

    service = AnalyticsService(LargeRepository(), max_rows=100)
    with pytest.raises(HTTPException) as exc:
        service.summarize(uuid4())
    assert exc.value.status_code == 422
    assert "100" in exc.value.detail


def test_csv_sanitization_neutralizes_spreadsheet_formulas():
    assert sanitize_csv_cell("=CMD()") == "'=CMD()"
    assert sanitize_csv_cell("+1+1") == "'+1+1"
    assert sanitize_csv_cell("-2+3") == "'-2+3"
    assert sanitize_csv_cell("@SUM(A1)") == "'@SUM(A1)"
    assert sanitize_csv_cell("\t=1") == "'\t=1"
    assert sanitize_csv_cell(98.5) == 98.5
    assert sanitize_csv_cell("normal-id-123") == "normal-id-123"

    csv_text = build_readings_csv([{"id": "=HYPERLINK()", "heart_rate": 80}])
    assert "'=HYPERLINK()" in csv_text
