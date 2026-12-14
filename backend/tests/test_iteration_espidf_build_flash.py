import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from app.main import app
from app.services.espidf_service import EspIdfService


GPIO_PARAMETERS = {"pin": 18, "initial_state": "HIGH", "delay_ms": 1000}


class RecordingRunner:
    def __init__(self, version: str = "5.4.4") -> None:
        self.version = version
        self.commands: list[dict[str, object]] = []
        self.build_return_code = 0
        self.build_output = "Project build complete"
        self.flash_return_code = 0
        self.flash_output = "Hash of data verified"
        self.timeout_on_build = False

    def __call__(self, **kwargs):
        self.commands.append(kwargs)
        command = kwargs["args"][-1]
        if command.endswith("--version"):
            return SimpleNamespace(returncode=0, stdout=f"ESP-IDF v{self.version}\n", stderr="")
        if command.endswith("set-target esp32"):
            return SimpleNamespace(returncode=0, stdout="Target set to esp32\n", stderr="")
        if command.endswith(" build"):
            if self.timeout_on_build:
                raise subprocess.TimeoutExpired(kwargs["args"], kwargs["timeout"], output="building...")
            return SimpleNamespace(returncode=self.build_return_code, stdout=self.build_output, stderr="")
        if command.endswith(" flash"):
            return SimpleNamespace(returncode=self.flash_return_code, stdout=self.flash_output, stderr="")
        return SimpleNamespace(returncode=1, stdout="", stderr="Unexpected command")


class EspIdfServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.temp_path = Path(self.temporary.name)
        self.idf_path = self.temp_path / "Espressif Tools With Spaces" / "esp-idf-v5.4.4"
        self.idf_path.mkdir(parents=True)
        (self.idf_path / "export.bat").write_text("@echo off\n", encoding="utf-8")
        self.workspace_root = self.temp_path / "runtime" / "workspaces"
        self.runner = RecordingRunner()

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def service(self, *, ports=()) -> EspIdfService:
        return EspIdfService(
            idf_path=self.idf_path,
            workspace_root=self.workspace_root,
            process_runner=self.runner,
            ports_provider=lambda: ports,
            build_timeout_seconds=30,
            flash_timeout_seconds=30,
        )

    def successful_build(self, *, ports=()):
        service = self.service(ports=ports)
        result = service.build("gpio_led_output_basic", GPIO_PARAMETERS)
        self.assertTrue(result.success)
        self.assertIsNotNone(result.job_id)
        return service, result

    def test_missing_espidf_is_reported_without_starting_a_process(self) -> None:
        service = EspIdfService(
            idf_path=self.temp_path / "missing",
            workspace_root=self.workspace_root,
            process_runner=self.runner,
        )

        status = service.get_status()

        self.assertFalse(status.installed)
        self.assertFalse(status.ready)
        self.assertEqual(status.error_category, "ESP_IDF_NOT_INSTALLED")
        self.assertEqual(self.runner.commands, [])

    def test_detected_expected_version_is_ready_for_esp32(self) -> None:
        status = self.service().get_status()

        self.assertTrue(status.installed)
        self.assertTrue(status.ready)
        self.assertEqual(status.version, "5.4.4")
        self.assertEqual(status.target, "esp32")

    def test_unexpected_version_is_installed_but_not_ready(self) -> None:
        self.runner.version = "6.0.0"

        status = self.service().get_status()

        self.assertTrue(status.installed)
        self.assertFalse(status.ready)
        self.assertEqual(status.error_category, "UNEXPECTED_VERSION")

    def test_windows_path_with_spaces_is_quoted_and_shell_is_never_enabled(self) -> None:
        self.service().get_status()

        invocation = self.runner.commands[0]
        command = invocation["args"][-1]
        self.assertIn(f'"{self.idf_path}\\export.bat"', command)
        self.assertIs(invocation["shell"], False)

    def test_offline_managed_python_and_git_are_added_before_the_existing_path(self) -> None:
        tools_root = self.temp_path / "Espressif Offline Tools"
        idf_path = tools_root / "frameworks" / "esp-idf-v5.4.4"
        idf_path.mkdir(parents=True)
        (idf_path / "export.bat").write_text("@echo off\n", encoding="utf-8")
        managed_python = tools_root / "tools" / "idf-python" / "3.11.2"
        managed_git = tools_root / "tools" / "idf-git" / "2.44.0" / "cmd"
        older_python = tools_root / "tools" / "idf-python" / "3.9.9"
        older_git = tools_root / "tools" / "idf-git" / "2.9.0" / "cmd"
        managed_python.mkdir(parents=True)
        managed_git.mkdir(parents=True)
        older_python.mkdir(parents=True)
        older_git.mkdir(parents=True)
        (managed_python / "python.exe").touch()
        (managed_git / "git.exe").touch()
        (older_python / "python.exe").touch()
        (older_git / "git.exe").touch()

        with patch.dict("os.environ", {"IDF_TOOLS_PATH": ""}):
            service = EspIdfService(
                idf_path=idf_path,
                workspace_root=self.workspace_root,
                process_runner=self.runner,
            )
            status = service.get_status()

        self.assertTrue(status.ready)
        invocation_environment = self.runner.commands[0]["env"]
        path_entries = invocation_environment["PATH"].split(";")
        self.assertEqual(path_entries[:2], [str(managed_python.resolve()), str(managed_git.resolve())])
        self.assertEqual(invocation_environment["IDF_PATH"], str(idf_path.resolve()))
        self.assertEqual(invocation_environment["IDF_TOOLS_PATH"], str(tools_root.resolve()))

    def test_serial_ports_expose_available_metadata(self) -> None:
        ports = [
            SimpleNamespace(
                device="COM4",
                description="USB Serial Device",
                manufacturer="Example",
                vid=0x10C4,
                pid=0xEA60,
            )
        ]

        result = self.service(ports=ports).detect_ports()

        self.assertEqual(result.ports[0].device, "COM4")
        self.assertEqual(result.ports[0].manufacturer, "Example")
        self.assertEqual(result.ports[0].vid, 0x10C4)

    def test_successful_build_creates_complete_isolated_project_and_log(self) -> None:
        _, result = self.successful_build()
        job_dir = self.workspace_root / result.job_id

        self.assertEqual(result.status, "build_success")
        self.assertTrue(result.firmware_ready)
        self.assertEqual(result.exit_code, 0)
        self.assertTrue((job_dir / "project" / "CMakeLists.txt").is_file())
        self.assertTrue((job_dir / "project" / "main" / "CMakeLists.txt").is_file())
        self.assertTrue((job_dir / "project" / "main" / "main.c").is_file())
        self.assertTrue(any((job_dir / "logs").glob("build-*.log")))
        metadata = json.loads((job_dir / "job.json").read_text(encoding="utf-8"))
        self.assertTrue(metadata["build_success"])

    def test_two_new_builds_use_different_workspaces(self) -> None:
        service = self.service()

        first = service.build("gpio_led_output_basic", GPIO_PARAMETERS)
        second = service.build("gpio_led_output_basic", GPIO_PARAMETERS)

        self.assertNotEqual(first.job_id, second.job_id)
        self.assertTrue((self.workspace_root / first.job_id).is_dir())
        self.assertTrue((self.workspace_root / second.job_id).is_dir())

    def test_rebuild_reuses_job_and_skips_set_target_when_target_is_configured(self) -> None:
        service, first = self.successful_build()
        project_dir = self.workspace_root / first.job_id / "project"
        (project_dir / "sdkconfig").write_text('CONFIG_IDF_TARGET="esp32"\n', encoding="utf-8")
        initial_target_calls = sum("set-target esp32" in item["args"][-1] for item in self.runner.commands)

        second = service.build("gpio_led_output_basic", {**GPIO_PARAMETERS, "delay_ms": 500}, first.job_id)
        target_calls = sum("set-target esp32" in item["args"][-1] for item in self.runner.commands)

        self.assertTrue(second.success)
        self.assertEqual(second.job_id, first.job_id)
        self.assertEqual(target_calls, initial_target_calls)

    def test_compiler_failure_is_classified_as_system_not_student_error(self) -> None:
        self.runner.build_return_code = 1
        self.runner.build_output = "main.c:12:3: error: unknown symbol"

        result = self.service().build("gpio_led_output_basic", GPIO_PARAMETERS)

        self.assertFalse(result.success)
        self.assertEqual(result.error_category, "C_COMPILATION")
        self.assertEqual(result.error_origin, "system")
        self.assertIn("error: unknown symbol", result.logs)

    def test_build_timeout_is_reported(self) -> None:
        self.runner.timeout_on_build = True

        result = self.service().build("gpio_led_output_basic", GPIO_PARAMETERS)

        self.assertFalse(result.success)
        self.assertEqual(result.error_category, "TIMEOUT")
        self.assertIsNone(result.exit_code)

    def test_invalid_configuration_never_starts_espidf(self) -> None:
        result = self.service().build("gpio_led_output_basic", {"pin": 34})

        self.assertFalse(result.success)
        self.assertEqual(result.error_category, "INVALID_CONFIGURATION")
        self.assertEqual(result.error_origin, "configuration")
        self.assertEqual(self.runner.commands, [])

    def test_template_exception_is_an_internal_error(self) -> None:
        with patch("app.services.espidf_service.template_engine.preview_code", side_effect=RuntimeError("broken template")):
            result = self.service().build("gpio_led_output_basic", GPIO_PARAMETERS)

        self.assertEqual(result.error_category, "TEMPLATE_INTERNAL")
        self.assertEqual(result.error_origin, "system")
        self.assertIn("broken template", result.logs)

    def test_flash_is_blocked_without_successful_build(self) -> None:
        service = self.service()
        prepared = service.prepare_project("gpio_led_output_basic", GPIO_PARAMETERS)

        result = service.flash(prepared.job_id, "COM4")

        self.assertFalse(result.success)
        self.assertEqual(result.error_category, "BUILD_REQUIRED")

    def test_flash_rejects_port_that_is_not_currently_present(self) -> None:
        service, build = self.successful_build(ports=())

        result = service.flash(build.job_id, "COM4")

        self.assertFalse(result.success)
        self.assertEqual(result.error_category, "PORT_NOT_FOUND")

    def test_successful_flash_uses_only_detected_controlled_port(self) -> None:
        port = SimpleNamespace(device="COM4", description="ESP32", manufacturer=None, vid=None, pid=None)
        service, build = self.successful_build(ports=[port])

        result = service.flash(build.job_id, "com4")

        self.assertTrue(result.success)
        self.assertEqual(result.status, "flash_success")
        self.assertIn("no verifica", result.message)
        flash_command = next(item["args"][-1] for item in self.runner.commands if item["args"][-1].endswith(" flash"))
        self.assertIn("-p COM4 flash", flash_command)

    def test_failed_flash_preserves_firmware_ready_state(self) -> None:
        self.runner.flash_return_code = 2
        self.runner.flash_output = "A fatal error occurred: Failed to connect to ESP32"
        port = SimpleNamespace(device="COM7", description="ESP32", manufacturer=None, vid=None, pid=None)
        service, build = self.successful_build(ports=[port])

        result = service.flash(build.job_id, "COM7")

        self.assertFalse(result.success)
        self.assertTrue(result.firmware_ready)
        self.assertEqual(result.error_category, "DEVICE_CONNECTION")

    def test_invalid_port_cannot_inject_shell_arguments(self) -> None:
        service, build = self.successful_build()
        commands_before_flash = len(self.runner.commands)

        result = service.flash(build.job_id, "COM4 & whoami")

        self.assertEqual(result.error_category, "INVALID_PORT")
        self.assertEqual(len(self.runner.commands), commands_before_flash)

    def test_api_exposes_only_closed_espidf_actions(self) -> None:
        paths = {route.path for route in app.routes}

        self.assertTrue({"/api/espidf/status", "/api/espidf/ports", "/api/espidf/build", "/api/espidf/flash"}.issubset(paths))
        self.assertNotIn("/api/command", paths)


if __name__ == "__main__":
    unittest.main()
