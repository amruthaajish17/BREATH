"""API router registration for version 1 endpoints."""

from fastapi import APIRouter

from app.api.alerts import router as alerts_router
from app.api.caregivers import router as caregivers_router
from app.api.health import router as health_router
from app.api.patient_data import router as patient_data_router
from app.api.profiles import router as profiles_router
from app.api.sensors import router as sensors_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(profiles_router)
api_router.include_router(sensors_router)
api_router.include_router(caregivers_router)
api_router.include_router(patient_data_router)
api_router.include_router(alerts_router)

__all__ = ["api_router"]
