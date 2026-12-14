from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes_codegen import router as codegen_router
from app.api.routes_evidence import router as evidence_router
from app.api.routes_espidf import router as espidf_router
from app.api.routes_health import router as health_router
from app.api.routes_pins import router as pins_router
from app.api.routes_practices import router as practices_router
from app.api.routes_serial import router as serial_router
from app.api.routes_tutor import router as tutor_router
from app.runtime_paths import frontend_dist_dir
from app.services.serial_monitor_service import serial_monitor_service
from app.services.tutor.llama_cpp_client import llama_cpp_client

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
app.include_router(espidf_router, prefix="/api")
app.include_router(serial_router, prefix="/api")


@app.on_event("shutdown")
def close_serial_monitor() -> None:
    serial_monitor_service.shutdown()
    llama_cpp_client.shutdown()


FRONTEND_DIST = frontend_dist_dir().resolve()
FRONTEND_INDEX = FRONTEND_DIST / "index.html"
FRONTEND_ASSETS = FRONTEND_DIST / "assets"

if FRONTEND_ASSETS.is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_ASSETS), name="frontend-assets")


@app.get("/{full_path:path}", include_in_schema=False)
def serve_frontend(full_path: str) -> FileResponse:
    """Serve the compiled SPA without turning unknown API routes into HTML."""
    if full_path == "api" or full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found")
    if not FRONTEND_INDEX.is_file():
        raise HTTPException(
            status_code=503,
            detail="El frontend compilado no está disponible. Ejecute npm run build durante el empaquetado.",
        )

    requested_file = (FRONTEND_DIST / full_path).resolve()
    if requested_file.is_relative_to(FRONTEND_DIST) and requested_file.is_file():
        return FileResponse(requested_file)
    return FileResponse(FRONTEND_INDEX)
