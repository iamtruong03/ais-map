from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.devices import router as devices_router
from app.api.tasks import router as tasks_router

app = FastAPI(
    title="AIS-MAP API",
    description="AIS Mobile Automation Platform - Core v0.1",
    version="0.1.0",
)

# Development-only CORS. Restrict origins before production deployment.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/health", tags=["System"])
async def health():
    return {
        "system": "AIS-MAP",
        "status": "running",
        "version": "0.1.0",
        "environment": "development",
    }


app.include_router(devices_router, prefix="/api/v1")
app.include_router(tasks_router, prefix="/api/v1")
