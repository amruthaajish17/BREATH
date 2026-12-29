"""Schemas for derived sensor summaries and downloadable reports."""
from datetime import datetime
from uuid import UUID
from pydantic import BaseModel

class MetricSummary(BaseModel):
    count: int
    average: float | None
    minimum: float | None
    maximum: float | None

class SensorAnalyticsResponse(BaseModel):
    patient_id: UUID
    start_date: datetime | None
    end_date: datetime | None
    total_readings: int
    metrics: dict[str, MetricSummary]
    note: str = "Descriptive summaries only; not a medical diagnosis or prediction."
