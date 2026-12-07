"""
Optional FastAPI microservice for Hotel PMS.
Prepared for future analytics, occupancy forecasting, or rate-recommendation tasks.
"""
from datetime import datetime, timezone
from fastapi import FastAPI

app = FastAPI(
    title="Hotel PMS Python Service",
    version="0.1.0",
    description="Optional FastAPI service prepared for future Hotel PMS analytics.",
)


@app.get("/health")
def health_check() -> dict[str, str]:
    """Return basic liveness metadata for Docker healthchecks."""
    return {
        "status": "ok",
        "service": "hotel-pms-python-service",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
