"""Punto de entrada del bootstrapper elevado del kit final."""

from __future__ import annotations

import argparse
import ctypes
import sys
from pathlib import Path

from installer.offline_installer import (
    INSTALL_ROOT,
    InstallFailure,
    configure_logging,
    format_results,
    install,
    run_self_check,
    uninstall_application,
)


def _message(title: str, text: str, error: bool = False) -> None:
    try:
        ctypes.windll.user32.MessageBoxW(0, text, title, 0x10 if error else 0x40)
    except Exception:
        pass


def main() -> int:
    parser = argparse.ArgumentParser(description="Instalador offline final de Entorno ESP32")
    parser.add_argument("--no-launch", action="store_true", help="No abrir la aplicación al finalizar")
    parser.add_argument("--self-check-only", action="store_true", help="Ejecutar solo la autocomprobación instalada")
    parser.add_argument("--uninstall-app", action="store_true", help="Desinstalar solo la aplicación")
    args = parser.parse_args()
    try:
        if args.uninstall_app:
            logger = configure_logging("desinstalacion")
            uninstall_application(logger)
            text = "La aplicación fue retirada. ESP-IDF, drivers, runtime y datos se conservaron."
        elif args.self_check_only:
            text = format_results(run_self_check(INSTALL_ROOT))
        else:
            kit_root = Path(sys.executable).resolve().parent if getattr(sys, "frozen", False) else Path(__file__).resolve().parents[1]
            text = "Instalación completada.\n\n" + format_results(install(kit_root, launch=not args.no_launch))
        print(text)
        _message("Entorno ESP32", text)
        return 0
    except InstallFailure as exc:
        text = f"La instalación se detuvo.\n\n{exc}"
        print(text, file=sys.stderr)
        _message("Entorno ESP32 - instalación detenida", text, error=True)
        return 1
    except Exception as exc:
        text = f"La instalación se detuvo por un error no esperado.\n\n{exc}"
        print(text, file=sys.stderr)
        _message("Entorno ESP32 - instalación detenida", text, error=True)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())

