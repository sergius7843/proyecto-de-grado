"""Autocomprobación local reutilizable instalada junto a la aplicación."""

from __future__ import annotations

import ctypes
import sys
from pathlib import Path

from installer.offline_installer import InstallFailure, format_results, run_self_check


def main() -> int:
    install_root = Path(sys.executable).resolve().parent if getattr(sys, "frozen", False) else Path(__file__).resolve().parents[1]
    try:
        text = format_results(run_self_check(install_root))
        print(text)
        ctypes.windll.user32.MessageBoxW(0, text, "Entorno ESP32 - autocomprobación", 0x40)
        return 0
    except InstallFailure as exc:
        text = f"Autocomprobación detenida.\n\n{exc}"
        print(text, file=sys.stderr)
        ctypes.windll.user32.MessageBoxW(0, text, "Entorno ESP32 - error", 0x10)
        return 1
    except Exception as exc:
        text = f"Error no esperado durante la autocomprobación.\n\n{exc}"
        print(text, file=sys.stderr)
        ctypes.windll.user32.MessageBoxW(0, text, "Entorno ESP32 - error", 0x10)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())

