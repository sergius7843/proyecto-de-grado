# -*- mode: python ; coding: utf-8 -*-

from pathlib import Path


project_root = Path(SPECPATH).resolve()
backend_root = project_root / "backend"
frontend_dist = project_root / "frontend" / "dist"
app_data = backend_root / "app" / "data"
app_templates = backend_root / "app" / "templates"

required_resources = [
    frontend_dist / "index.html",
    app_data / "practices.json",
    app_data / "pins_esp32.json",
    app_data / "parameter_rules.json",
    app_data / "tutor_rules.json",
    app_data / "tutor_knowledge_graph.json",
    app_data / "tutor_decision_trees.json",
    app_templates / "project.CMakeLists.txt.j2",
]
missing_resources = [str(path) for path in required_resources if not path.exists()]
if missing_resources:
    raise SystemExit("Faltan recursos para empaquetar:\n- " + "\n- ".join(missing_resources))

datas = [
    (str(frontend_dist), "frontend/dist"),
    (str(app_templates), "app/templates"),
]
datas.extend(
    (str(path), "app/data")
    for path in sorted(app_data.glob("*.json"))
    if path.name != "evidence_log.json"
)

hiddenimports = [
    "serial",
    "serial.serialwin32",
    "serial.tools.list_ports_windows",
    "uvicorn.lifespan.on",
    "uvicorn.logging",
    "uvicorn.loops.asyncio",
    "uvicorn.loops.auto",
    "uvicorn.protocols.http.auto",
    "uvicorn.protocols.http.h11_impl",
    "uvicorn.protocols.http.httptools_impl",
    "uvicorn.protocols.websockets.auto",
    "uvicorn.protocols.websockets.websockets_impl",
]

a = Analysis(
    [str(backend_root / "launcher.py")],
    pathex=[str(backend_root)],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=["tkinter"],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="EntornoESP32",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    console=False,
    disable_windowed_traceback=False,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=False,
    name="EntornoESP32",
)
