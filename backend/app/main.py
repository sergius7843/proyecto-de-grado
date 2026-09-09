from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_codegen import router as codegen_router
from app.api.routes_evidence import router as evidence_router
from app.api.routes_health import router as health_router
from app.api.routes_pins import router as pins_router
from app.api.routes_practices import router as practices_router
from app.api.routes_tutor import router as tutor_router

app = FastAPI(title="ESP32 Lab Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api")
app.include_router(practices_router, prefix="/api")
app.include_router(codegen_router, prefix="/api")
app.include_router(pins_router, prefix="/api")
app.include_router(tutor_router, prefix="/api")
app.include_router(evidence_router, prefix="/api")
