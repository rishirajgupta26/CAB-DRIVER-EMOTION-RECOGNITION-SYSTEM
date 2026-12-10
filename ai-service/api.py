import threading
from contextlib import asynccontextmanager
from datetime import datetime, timezone

import httpx
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from monitoring_state import monitoring_state
from main import main
from reporting import reporting_worker


reporting_thread = None
reporting_stop_event = None
reporting_lock = threading.Lock()


@asynccontextmanager
async def lifespan(app: FastAPI):
    monitoring_thread = threading.Thread(
        target=main,
        daemon=True,
        name="AI-Monitoring"
    )

    monitoring_thread.start()

    yield

    global reporting_stop_event

    with reporting_lock:
        if reporting_stop_event is not None:
            reporting_stop_event.set()


app = FastAPI(
    title="AI Driver Monitoring API",
    description="API for the Cab Driver Monitoring System",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "success": True,
        "message": "AI Driver Monitoring API is running"
    }


@app.get("/health")
def health_check():
    return {
        "success": True,
        "service": "AI Driver Monitoring",
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@app.get("/api/monitoring/latest")
def get_latest_monitoring():
    return {
        "success": True,
        "data": monitoring_state.get_latest()
    }


@app.post("/api/reporting/start")
def start_reporting(authorization: str | None = Header(default=None)):
    global reporting_thread, reporting_stop_event

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Driver authentication token required."
        )

    token = authorization.split(" ", 1)[1].strip()

    if not token:
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token."
        )

    headers = {"Authorization": f"Bearer {token}"}

    try:
        response = httpx.get(
            "http://127.0.0.1:5000/api/driver/monitoring",
            headers=headers,
            timeout=5.0
        )

        if response.status_code in (401, 403):
            raise HTTPException(
                status_code=401,
                detail="Driver token is invalid or unauthorized."
            )

        response.raise_for_status()

    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="Unable to verify token with Express backend."
        )

    with reporting_lock:
        if reporting_thread is not None and reporting_thread.is_alive():
            raise HTTPException(
                status_code=409,
                detail="Reporting worker is already running."
            )

        reporting_stop_event = threading.Event()

        reporting_thread = threading.Thread(
            target=reporting_worker,
            args=(reporting_stop_event, token),
            daemon=True,
            name="Backend-Reporting"
        )

        reporting_thread.start()

    return {
        "success": True,
        "message": "Backend reporting worker started successfully."
    }