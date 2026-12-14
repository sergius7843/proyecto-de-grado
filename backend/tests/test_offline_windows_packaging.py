import io
import os
import logging
import socket
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path, PurePosixPath
from unittest.mock import patch


PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from fastapi.testclient import TestClient

from app.main import FRONTEND_DIST, app
from app.runtime_paths import data_dir, frontend_dist_dir, templates_dir, writable_runtime_root
from launcher import HOST, FIRST_PORT, _find_available_port
from installer.offline_installer import (
    EXPECTED_MODEL_SHA256,
    InstallFailure,
    ManifestEntry,
    _run,
    calculate_path_lengths,
    copy_and_verify_kit,
    copy_file,
    ensure_directory,
    parse_manifest_line,
    path_exists,
    replace_path,
    remove_tree,
    run_espidf_build_smoke_test,
    sha256_file,
    staged_relative_path,
    validate_espidf,
    verify_manifest,
    windows_filesystem_path,
)


class RuntimePathTests(unittest.TestCase):
    def test_resource_paths_do_not_depend_on_current_working_directory(self) -> None:
        original_directory = Path.cwd()
        try:
            os.chdir(Path(os.environ.get("TEMP", original_directory)))
            self.assertTrue((data_dir() / "practices.json").is_file())
            self.assertTrue((templates_dir() / "project.CMakeLists.txt.j2").is_file())
            self.assertEqual(frontend_dist_dir().resolve(), FRONTEND_DIST)
        finally:
            os.chdir(original_directory)

    def test_runtime_root_is_writable(self) -> None:
        runtime_root = writable_runtime_root()
        self.assertTrue(runtime_root.is_dir())
        self.assertTrue(os.access(runtime_root, os.W_OK))


class ProductionServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.client = TestClient(app)

    def test_unknown_api_route_is_not_intercepted_by_spa(self) -> None:
        response = self.client.get("/api/no-existe")

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.headers["content-type"], "application/json")

    def test_frontend_root_and_spa_fallback(self) -> None:
        if not (FRONTEND_DIST / "index.html").is_file():
            self.skipTest("frontend/dist se genera antes de la prueba de empaquetado")

        root = self.client.get("/")
        fallback = self.client.get("/ruta-spa-de-prueba")

        self.assertEqual(root.status_code, 200)
        self.assertIn("text/html", root.headers["content-type"])
        self.assertEqual(fallback.status_code, 200)
        self.assertEqual(root.text, fallback.text)

    def test_launcher_uses_loopback_and_skips_an_occupied_port(self) -> None:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as occupied:
            try:
                occupied.bind((HOST, FIRST_PORT))
            except OSError:
                self.skipTest(f"El puerto {FIRST_PORT} ya estaba ocupado por otro proceso")
            occupied.listen(1)

            selected = _find_available_port()

        self.assertEqual(HOST, "127.0.0.1")
        self.assertNotEqual(selected, FIRST_PORT)
        self.assertLess(selected, FIRST_PORT + 50)


class OfflineInstallerIntegrityTests(unittest.TestCase):
    def _create_installed_espidf_layout(self, root: Path) -> tuple[Path, Path]:
        framework = root / "frameworks" / "esp-idf-v5.4.4"
        required_files = (
            framework / "export.bat",
            framework / "tools" / "idf.py",
            root / "tools" / "idf-python" / "3.11.2" / "python.exe",
            root / "python_env" / "idf5.4_py3.11_env" / "Scripts" / "python.exe",
            root / "tools" / "idf-git" / "2.44.0" / "cmd" / "git.exe",
            root / "tools" / "cmake" / "3.30.2" / "bin" / "cmake.exe",
            root / "tools" / "ninja" / "1.12.1" / "ninja.exe",
            root
            / "tools"
            / "xtensa-esp-elf"
            / "esp-14.2.0_20260121"
            / "xtensa-esp-elf"
            / "bin"
            / "xtensa-esp32-elf-gcc.exe",
        )
        for path in required_files:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.touch()
        (framework / "components" / "soc" / "esp32").mkdir(parents=True)
        return root, framework

    def test_runtime_validation_matches_installed_layout_and_does_not_require_dot_git(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            esp_root, framework = self._create_installed_espidf_layout(Path(directory) / "Espressif")
            self.assertFalse((framework / ".git").exists())
            completed = subprocess.CompletedProcess(["cmd.exe"], 0, "ESP-IDF v5.4.4\n", "")

            with patch("installer.offline_installer._run", return_value=completed) as runner:
                version = validate_espidf(esp_root)

            self.assertEqual(version, "5.4.4")
            command = runner.call_args.args[0]
            keyword_arguments = runner.call_args.kwargs
            self.assertIn("idf.py --version", command[-1])
            self.assertNotIn("fsck", " ".join(command).casefold())
            self.assertNotIn("submodule", " ".join(command).casefold())
            self.assertEqual(keyword_arguments["cwd"], framework)
            self.assertEqual(keyword_arguments["environment"]["IDF_PATH"], str(framework))
            self.assertEqual(keyword_arguments["environment"]["IDF_TOOLS_PATH"], str(esp_root))

    def test_runtime_smoke_build_targets_esp32_without_git_repository_checks(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            esp_root, framework = self._create_installed_espidf_layout(Path(directory) / "Espressif")
            logger = logging.getLogger("test-runtime-smoke-build")
            observed: dict[str, object] = {}

            def complete_build(command, **kwargs):
                project = Path(kwargs["cwd"])
                observed["command"] = command
                observed["environment"] = kwargs["environment"]
                observed["project_files"] = (
                    (project / "CMakeLists.txt").is_file(),
                    (project / "main" / "CMakeLists.txt").is_file(),
                    (project / "main" / "main.c").is_file(),
                )
                firmware = project / "build" / "entorno_esp32_runtime_check.bin"
                firmware.parent.mkdir(parents=True)
                firmware.write_bytes(b"firmware real simulado por el runner unitario")
                return subprocess.CompletedProcess(command, 0, "Project build complete\n", "")

            with patch("installer.offline_installer.PROGRAM_DATA_ROOT", Path(directory) / "ProgramData"), patch(
                "installer.offline_installer._run", side_effect=complete_build
            ):
                elapsed = run_espidf_build_smoke_test(esp_root, logger)

            command_text = " ".join(observed["command"])
            self.assertGreaterEqual(elapsed, 0)
            self.assertEqual(observed["project_files"], (True, True, True))
            self.assertIn("set-target esp32", command_text)
            self.assertIn("idf.py build", command_text)
            self.assertNotIn("fsck", command_text.casefold())
            self.assertNotIn("submodule", command_text.casefold())
            self.assertEqual(observed["environment"]["IDF_PATH"], str(framework))

    def test_exit_128_reports_command_cwd_and_detected_idf_environment(self) -> None:
        stream = io.StringIO()
        logger = logging.getLogger("test-exit-128-diagnostics")
        logger.handlers.clear()
        logger.addHandler(logging.StreamHandler(stream))
        logger.propagate = False
        environment = {
            "IDF_PATH": r"C:\Espressif\frameworks\esp-idf-v5.4.4",
            "IDF_TOOLS_PATH": r"C:\Espressif",
        }
        failed = subprocess.CompletedProcess(["git.exe"], 128, "", "fatal: not a git repository")

        with patch("installer.offline_installer.subprocess.run", return_value=failed):
            with self.assertRaises(InstallFailure) as context:
                _run(
                    ["git.exe", "fsck", "--full", "--strict"],
                    stage="ESP-IDF",
                    timeout=30,
                    cwd=Path(r"C:\Espressif\frameworks\esp-idf-v5.4.4"),
                    environment=environment,
                    logger=logger,
                )

        diagnostic = str(context.exception)
        self.assertEqual(context.exception.code, "EXIT_128")
        self.assertIn("Comando exacto: git.exe fsck --full --strict", diagnostic)
        self.assertIn(r"cwd exacto: C:\Espressif\frameworks\esp-idf-v5.4.4", diagnostic)
        self.assertIn("IDF_PATH detectado: " + environment["IDF_PATH"], diagnostic)
        self.assertIn("IDF_TOOLS_PATH detectado: " + environment["IDF_TOOLS_PATH"], diagnostic)
        self.assertIn("fatal: not a git repository", diagnostic)
        self.assertIn("EXIT_128", stream.getvalue())

    def test_failed_staging_verification_removes_short_slot(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            kit = root / "kit"
            artifact = kit / "payload" / "app" / "critical.bin"
            artifact.parent.mkdir(parents=True)
            artifact.write_bytes(b"contenido local")
            manifest = kit / "SHA256SUMS.txt"
            manifest.write_text("0" * 64 + "  payload/app/critical.bin\n", encoding="utf-8")
            short_root = root / "s"
            logger = logging.getLogger("test-short-staging-cleanup")

            with patch("installer.offline_installer.EXPECTED_MANIFEST_SHA256", sha256_file(manifest)), patch(
                "installer.offline_installer.STAGING_ROOT", short_root
            ):
                with self.assertRaises(InstallFailure) as context:
                    copy_and_verify_kit(kit, logger)

            self.assertEqual(context.exception.code, "HASH_MISMATCH")
            self.assertFalse(path_exists(short_root))

    def test_short_staging_layout_removes_redundant_payload_hierarchy(self) -> None:
        self.assertEqual(
            staged_relative_path("payload/esp-idf/image/frameworks/esp-idf-v5.4.4/export.bat"),
            PurePosixPath("idf/frameworks/esp-idf-v5.4.4/export.bat"),
        )
        self.assertEqual(staged_relative_path("payload/app/EntornoESP32.exe"), PurePosixPath("app/EntornoESP32.exe"))
        self.assertEqual(staged_relative_path("payload/llm/llama.cpp/llama-server.exe"), PurePosixPath("llm/llama.cpp/llama-server.exe"))

    def test_path_preflight_includes_over_260_source_and_shortens_staging(self) -> None:
        long_tail = "/".join(["segmento_" + "x" * 42] * 4 + ["artifact.bin"])
        entries = [ManifestEntry("0" * 64, f"payload/esp-idf/image/{long_tail}")]

        report = calculate_path_lengths(
            Path(r"C:\KIT_ENTORNO_ESP32_FINAL"),
            entries,
            Path(r"C:\E32S\1"),
        )

        self.assertGreater(report.source_max_length, 260)
        self.assertLess(report.staging_max_length, 260)
        self.assertLess(report.final_destination_max_length, 260)
        self.assertNotIn("payload\\esp-idf\\image", report.staging_longest_path)

    @unittest.skipUnless(os.name == "nt", "La prueba de rutas Win32 extendidas solo aplica en Windows")
    def test_copy_hash_verify_and_remove_support_real_path_over_260(self) -> None:
        root = Path(tempfile.mkdtemp(prefix="e32-long-path-"))
        source_root = root / "source"
        destination_root = root / "destination"
        relative = Path(*(["segment_" + "x" * 62] * 4), "critical.bin")
        source = source_root / relative
        destination = destination_root / relative
        self.assertGreater(len(str(source.absolute())), 260)
        try:
            ensure_directory(source.parent)
            with open(windows_filesystem_path(source), "wb") as handle:
                handle.write(b"contenido verificado sobre una ruta Win32 larga")
            entry = ManifestEntry(sha256_file(source), PurePosixPath(*relative.parts).as_posix())
            verify_manifest(source_root, [entry])

            copy_file(source, destination)
            verify_manifest(destination_root, [entry])
            self.assertTrue(path_exists(destination))
            rollback_target = root / "rollback" / relative
            ensure_directory(rollback_target.parent)
            replace_path(destination, rollback_target)
            self.assertFalse(path_exists(destination))
            self.assertEqual(sha256_file(rollback_target), entry.sha256)
        finally:
            if path_exists(root):
                remove_tree(root)
        self.assertFalse(path_exists(root))

    def test_manifest_accepts_spaces_and_rejects_path_traversal(self) -> None:
        parsed = parse_manifest_line("0" * 64 + "  payload/app/con espacios/archivo.exe")
        self.assertEqual(parsed.relative_path, "payload/app/con espacios/archivo.exe")

        with self.assertRaises(ValueError):
            parse_manifest_line("0" * 64 + "  payload/../fuera.txt")
        with self.assertRaises(ValueError):
            parse_manifest_line("0" * 64 + r"  C:\fuera.txt")

    def test_manifest_verification_fails_closed(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            artifact = root / "payload" / "critical.bin"
            artifact.parent.mkdir(parents=True)
            artifact.write_bytes(b"contenido local")
            entry = ManifestEntry(sha256_file(artifact), "payload/critical.bin")
            verify_manifest(root, [entry])

            artifact.write_bytes(b"contenido corrupto")
            with self.assertRaises(InstallFailure) as context:
                verify_manifest(root, [entry])

        self.assertEqual(context.exception.stage, "integridad")
        self.assertEqual(context.exception.code, "HASH_MISMATCH")

    def test_approved_qwen_hash_is_frozen(self) -> None:
        self.assertEqual(
            EXPECTED_MODEL_SHA256,
            "626b4a6678b86442240e33df819e00132d3ba7dddfe1cdc4fbb18e0a9615c62d",
        )

    def test_installer_source_has_no_remote_repair_commands(self) -> None:
        source = (PROJECT_ROOT / "installer" / "offline_installer.py").read_text(encoding="utf-8").casefold()
        forbidden = (
            "git clone",
            "git fetch",
            "git pull",
            "submodule update",
            "pip install",
            "invoke-webrequest",
            "winget",
            "curl ",
        )
        for command in forbidden:
            self.assertNotIn(command, source)


if __name__ == "__main__":
    unittest.main()
