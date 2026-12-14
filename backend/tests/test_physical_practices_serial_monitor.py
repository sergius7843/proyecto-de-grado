import asyncio
import queue
import subprocess
import time
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient
from serial import SerialException

from app.api.routes_espidf import flash_firmware
from app.main import app
from app.models.espidf_models import EspIdfFlashRequest, EspIdfOperationResponse
from app.services.serial_monitor_service import (
    SERIAL_BAUD_RATE,
    SerialMonitorError,
    SerialMonitorService,
    serial_monitor_service,
)
from app.services.template_engine import preview_code


class FakeSerial:
    def __init__(self) -> None:
        self.closed = False
        self.close_calls = 0
        self.input: queue.Queue[bytes | BaseException] = queue.Queue()

    def readline(self):
        if self.closed:
            return b""
        try:
            value = self.input.get(timeout=0.02)
        except queue.Empty:
            return b""
        if isinstance(value, BaseException):
            raise value
        return value

    def close(self) -> None:
        self.closed = True
        self.close_calls += 1


class RecordingSerialFactory:
    def __init__(self, error: BaseException | None = None) -> None:
        self.error = error
        self.calls: list[dict[str, object]] = []
        self.instances: list[FakeSerial] = []

    def __call__(self, **kwargs):
        self.calls.append(kwargs)
        if self.error is not None:
            raise self.error
        instance = FakeSerial()
        self.instances.append(instance)
        return instance


class SerialMonitorServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.factory = RecordingSerialFactory()
        self.ports = [SimpleNamespace(device="COM4"), SimpleNamespace(device="COM5")]
        self.service = SerialMonitorService(
            ports_provider=lambda: self.ports,
            serial_factory=self.factory,
        )

    def tearDown(self) -> None:
        self.service.shutdown()

    def test_valid_port_starts_read_only_monitor_at_fixed_baud_rate(self) -> None:
        status = self.service.start("COM4")

        self.assertEqual(status.state, "listening")
        self.assertEqual(status.port, "COM4")
        self.assertEqual(status.baud_rate, 115200)
        self.assertEqual(self.factory.calls[0]["baudrate"], SERIAL_BAUD_RATE)
        self.assertNotIn("write", self.factory.calls[0])

    def test_invalid_or_undetected_port_never_opens_serial(self) -> None:
        with self.assertRaises(SerialMonitorError) as malformed:
            self.service.start("COM4 & calc.exe")
        with self.assertRaises(SerialMonitorError) as missing:
            self.service.start("COM9")

        self.assertEqual(malformed.exception.category, "INVALID_PORT")
        self.assertEqual(missing.exception.category, "PORT_NOT_FOUND")
        self.assertEqual(self.factory.calls, [])

    def test_double_start_reuses_the_single_open_connection(self) -> None:
        first = self.service.start("COM4")
        second = self.service.start("com4")

        self.assertEqual(first.state, "listening")
        self.assertEqual(second.state, "listening")
        self.assertEqual(len(self.factory.calls), 1)

    def test_stop_closes_handle_and_finishes_reader_thread(self) -> None:
        self.service.start("COM4")
        reader = self.service._reader_thread

        status = self.service.stop()

        self.assertEqual(status.state, "stopped")
        self.assertTrue(self.factory.instances[0].closed)
        self.assertFalse(reader.is_alive())
        self.assertIsNone(self.service._reader_thread)

    def test_changing_com_closes_previous_handle_before_opening_next(self) -> None:
        self.service.start("COM4")
        first = self.factory.instances[0]

        status = self.service.start("COM5")

        self.assertTrue(first.closed)
        self.assertEqual(status.port, "COM5")
        self.assertEqual(len(self.factory.instances), 2)
        self.assertFalse(self.factory.instances[1].closed)

    def test_busy_port_exposes_clear_error_state(self) -> None:
        service = SerialMonitorService(
            ports_provider=lambda: self.ports,
            serial_factory=RecordingSerialFactory(SerialException("Access is denied")),
        )

        with self.assertRaises(SerialMonitorError) as raised:
            service.start("COM4")

        self.assertEqual(raised.exception.category, "PORT_BUSY")
        self.assertEqual(service.status().state, "error")
        self.assertIn("otro proceso", service.status().message)

    def test_physical_disconnect_moves_monitor_to_error_and_closes_handle(self) -> None:
        self.service.start("COM4")
        serial_handle = self.factory.instances[0]
        serial_handle.input.put(SerialException("device disconnected"))

        deadline = time.monotonic() + 1
        while self.service.status().state != "error" and time.monotonic() < deadline:
            time.sleep(0.01)

        self.assertEqual(self.service.status().state, "error")
        self.assertEqual(self.service.status().error_category, "SERIAL_DISCONNECTED")
        self.assertTrue(serial_handle.closed)

    def test_stream_decodes_invalid_utf8_and_bounds_each_subscriber_queue(self) -> None:
        async def exercise() -> None:
            loop = asyncio.get_running_loop()
            subscriber = self.service.subscribe(loop)
            self.service.start("COM4")
            self.factory.instances[0].input.put(b"[PRACTICA] ADC: \xff\n")

            line_event = None
            deadline = loop.time() + 1
            while line_event is None and loop.time() < deadline:
                event = await asyncio.wait_for(subscriber.get(), timeout=0.5)
                if event["type"] == "line":
                    line_event = event
            self.assertIsNotNone(line_event)
            self.assertIn("�", line_event["line"])

            for number in range(400):
                self.service._broadcast({"type": "line", "line": str(number)})
            await asyncio.sleep(0.05)
            self.assertLessEqual(subscriber.qsize(), 256)
            self.service.unsubscribe(subscriber)

        asyncio.run(exercise())

    def test_flash_reservation_stops_monitor_and_blocks_reopen_until_finished(self) -> None:
        self.service.start("COM4")

        was_active = self.service.prepare_for_flash("COM4")

        self.assertTrue(was_active)
        self.assertTrue(self.factory.instances[0].closed)
        with self.assertRaises(SerialMonitorError) as raised:
            self.service.start("COM4")
        self.assertEqual(raised.exception.category, "FLASH_IN_PROGRESS")

        status = self.service.finish_flash("COM4", success=True, monitor_was_active=True)
        self.assertEqual(status.state, "stopped")
        self.assertIn("iniciar nuevamente", status.message)

    def test_monitor_never_executes_a_process_or_shell(self) -> None:
        with patch.object(subprocess, "run") as process_run:
            self.service.start("COM4")
            self.service.stop()

        process_run.assert_not_called()


class SerialMonitorApiTests(unittest.TestCase):
    def tearDown(self) -> None:
        serial_monitor_service.shutdown()

    def test_status_and_start_endpoints_use_detected_port_and_websocket_schema(self) -> None:
        factory = RecordingSerialFactory()
        with (
            patch.object(serial_monitor_service, "_ports_provider", return_value=[SimpleNamespace(device="COM8")]),
            patch.object(serial_monitor_service, "_serial_factory", factory),
            TestClient(app) as client,
        ):
            initial = client.get("/api/serial/status")
            started = client.post("/api/serial/start", json={"port": "COM8"})
            with client.websocket_connect("/api/serial/ws") as websocket:
                event = websocket.receive_json()

        self.assertEqual(initial.status_code, 200)
        self.assertEqual(started.status_code, 200)
        self.assertEqual(started.json()["baud_rate"], 115200)
        self.assertEqual(event["type"], "status")

    def test_api_rejects_arbitrary_port_payload_without_opening_serial(self) -> None:
        factory = RecordingSerialFactory()
        with (
            patch.object(serial_monitor_service, "_ports_provider", return_value=[SimpleNamespace(device="COM8")]),
            patch.object(serial_monitor_service, "_serial_factory", factory),
            TestClient(app) as client,
        ):
            response = client.post("/api/serial/start", json={"port": "COM8 && whoami"})

        self.assertEqual(response.status_code, 422)
        self.assertEqual(factory.calls, [])


class FlashCoordinationTests(unittest.TestCase):
    def test_flash_route_releases_monitor_before_flash_and_reports_post_flash_state(self) -> None:
        events: list[str] = []
        response = EspIdfOperationResponse(
            success=True,
            status="flash_success",
            duration_ms=1,
            job_id="job",
            firmware_ready=True,
            message="ok",
        )

        with (
            patch(
                "app.api.routes_espidf.serial_monitor_service.prepare_for_flash",
                side_effect=lambda port: events.append(f"stop:{port}") or True,
            ),
            patch(
                "app.api.routes_espidf.espidf_service.flash",
                side_effect=lambda job, port: events.append(f"flash:{port}") or response,
            ),
            patch(
                "app.api.routes_espidf.serial_monitor_service.finish_flash",
                side_effect=lambda port, success, monitor_was_active: events.append(f"finish:{port}:{success}"),
            ),
        ):
            result = flash_firmware(EspIdfFlashRequest(job_id="job", port="COM4"))

        self.assertTrue(result.success)
        self.assertEqual(events, ["stop:COM4", "flash:COM4", "finish:COM4:True"])


class GeneratedSerialMessagesTests(unittest.TestCase):
    @staticmethod
    def main_code(response) -> str:
        return next(item.content for item in response.files if item.path.endswith("main.c"))

    def test_generated_practice_lines_are_clear_and_keep_expected_intervals(self) -> None:
        button = preview_code("gpio_button_input_pullup", {"pin": 18, "input_mode": "INPUT_PULLUP"})
        adc = preview_code(
            "adc_potentiometer_read_basic",
            {"pin": 34, "resolution_bits": 12, "attenuation": "ADC_ATTEN_DB_11"},
        )
        integrated = preview_code(
            "pwm_adc_led_control",
            {
                "adc_pin": 34,
                "pwm_pin": 18,
                "adc_resolution_bits": 12,
                "frequency_hz": 5000,
                "pwm_resolution_bits": 8,
                "adc_attenuation": "ADC_ATTEN_DB_11",
            },
        )
        button_code = self.main_code(button)
        adc_code = self.main_code(adc)
        integrated_code = self.main_code(integrated)

        self.assertIn('[PRACTICA] Estado: %s', button_code)
        self.assertIn("button_state ? \"HIGH\" : \"LOW\"", button_code)
        self.assertIn("pdMS_TO_TICKS(300)", button_code)
        self.assertIn("[PRACTICA] ADC: %d", adc_code)
        self.assertIn("[PRACTICA] ADC: %d | Duty: %lu %%", integrated_code)
        self.assertIn("pdMS_TO_TICKS(300)", integrated_code)


if __name__ == "__main__":
    unittest.main()
