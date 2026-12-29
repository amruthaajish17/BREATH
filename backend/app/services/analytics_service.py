"""Descriptive analytics and CSV export helpers for authorized sensor readings."""

import csv
from datetime import datetime
import io
from statistics import fmean
from typing import TYPE_CHECKING, Any
from uuid import UUID

from fastapi import HTTPException, status

from app.core.config import get_settings
from app.schemas.analytics import MetricSummary, SensorAnalyticsResponse

if TYPE_CHECKING:
    from app.repositories.sensor_repo import SensorRepository

METRICS = ("heart_rate", "spo2", "body_temperature", "room_temperature", "humidity", "air_quality")
CSV_FIELDS = [
    "id",
    "device_id",
    "patient_id",
    "heart_rate",
    "spo2",
    "body_temperature",
    "room_temperature",
    "humidity",
    "air_quality",
    "recorded_at",
    "received_at",
]
FORMULA_TRIGGER_CHARS = ("=", "+", "-", "@", "\t", "\r")


def sanitize_csv_cell(value: Any) -> Any:
    """Neutralize spreadsheet formula injection in string cells."""
    if isinstance(value, str):
        stripped = value.lstrip()
        if stripped.startswith(FORMULA_TRIGGER_CHARS):
            return f"'{value}"
    return value


def build_readings_csv(rows: list[dict[str, Any]]) -> str:
    """Serialize sensor reading rows into a formula-safe CSV string."""
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=CSV_FIELDS, extrasaction="ignore")
    writer.writeheader()
    for row in rows:
        sanitized_row = {field: sanitize_csv_cell(row.get(field)) for field in CSV_FIELDS}
        writer.writerow(sanitized_row)
    return output.getvalue()


class AnalyticsService:
    """Computes bounded descriptive summaries and exports from authorized sensor readings."""

    def __init__(self, repository: "SensorRepository", max_rows: int | None = None) -> None:
        self.repo = repository
        self.max_rows = max_rows if max_rows is not None else get_settings().max_export_rows

    def fetch_readings(
        self,
        patient_id: UUID,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
    ) -> tuple[list[dict[str, Any]], int]:
        """Fetch patient readings up to the configured max_rows cap."""
        rows: list[dict[str, Any]] = []
        offset = 0
        page_size = min(200, self.max_rows)
        total = 0

        while True:
            page, total = self.repo.get_readings_for_patient(
                patient_id,
                start_date,
                end_date,
                limit=page_size,
                offset=offset,
            )
            if total > self.max_rows:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail=(
                        f"Requested date range exceeds maximum limit of {self.max_rows} rows. "
                        "Please narrow start_date and end_date."
                    ),
                )
            rows.extend(page)
            if len(rows) > self.max_rows:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail=(
                        f"Requested date range exceeds maximum limit of {self.max_rows} rows. "
                        "Please narrow start_date and end_date."
                    ),
                )
            offset += len(page)
            if not page or offset >= total:
                break

        return rows, total

    def summarize(
        self,
        patient_id: UUID,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
    ) -> SensorAnalyticsResponse:
        rows, total = self.fetch_readings(patient_id, start_date, end_date)
        summaries = {}
        for metric in METRICS:
            values = [float(row[metric]) for row in rows if row.get(metric) is not None]
            summaries[metric] = MetricSummary(
                count=len(values),
                average=round(fmean(values), 2) if values else None,
                minimum=round(min(values), 2) if values else None,
                maximum=round(max(values), 2) if values else None,
            )
        return SensorAnalyticsResponse(
            patient_id=patient_id,
            start_date=start_date,
            end_date=end_date,
            total_readings=total,
            metrics=summaries,
        )
