import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from app.models.tutor_models import TutorContext, TutorRequest
from app.models.validation_models import ValidationIssue
from app.services import template_engine, validation_engine
from app.services.tutor.prompt_builder import summarize_context
from app.services.tutor.rule_engine import find_rule
from app.services.tutor.tutor_orchestrator import answer_tutor


PWM_PRACTICE = "pwm_led_brightness_basic"
INTEGRATED_PRACTICE = "pwm_adc_led_control"


class PwmPracticeValidationTests(unittest.TestCase):
    def test_valid_pwm_configuration_generates_parameterized_code_and_trace(self) -> None:
        preview = template_engine.preview_code(
            PWM_PRACTICE,
            {"pin": 18, "frequency_hz": 5000, "resolution_bits": 10, "duty_percent": 75},
        )

        self.assertTrue(preview.validation.can_generate)
        self.assertEqual(preview.validation.status, "valid")
        self.assertIn("GPIO_NUM_18", preview.files[0].content)
        self.assertIn("PWM_FREQUENCY_HZ 5000", preview.files[0].content)
        self.assertIn("LEDC_TIMER_10_BIT", preview.files[0].content)
        self.assertIn("DUTY_PERCENT 75", preview.files[0].content)
        self.assertEqual(
            {item.parameter for item in preview.trace},
            {"pin", "frequency_hz", "resolution_bits", "duty_percent"},
        )

    def test_input_only_pin_is_rejected_for_pwm(self) -> None:
        preview = template_engine.preview_code(PWM_PRACTICE, {"pin": 34})

        self.assertIn("PIN_NOT_PWM_COMPATIBLE", {issue.code for issue in preview.validation.errors})
        self.assertFalse(preview.validation.can_generate)
        self.assertEqual(preview.files, [])
        self.assertEqual(preview.trace, [])

    def test_duty_and_frequency_ranges_block_code(self) -> None:
        for parameters, expected_field in [
            ({"pin": 18, "duty_percent": -1}, "duty_percent"),
            ({"pin": 18, "duty_percent": 101}, "duty_percent"),
            ({"pin": 18, "frequency_hz": 99}, "frequency_hz"),
            ({"pin": 18, "frequency_hz": 20001}, "frequency_hz"),
        ]:
            with self.subTest(parameters=parameters):
                preview = template_engine.preview_code(PWM_PRACTICE, parameters)
                self.assertFalse(preview.validation.can_generate)
                self.assertIn(expected_field, {issue.field for issue in preview.validation.errors})
                self.assertEqual(preview.files, [])

    def test_resolution_options_and_timer_combination_are_validated(self) -> None:
        unsupported = validation_engine.validate_practice(PWM_PRACTICE, {"pin": 18, "resolution_bits": 9})
        compatible = validation_engine.validate_practice(PWM_PRACTICE, {"pin": 18, "frequency_hz": 20000, "resolution_bits": 10})
        incompatible = validation_engine.validate_practice(PWM_PRACTICE, {"pin": 18, "frequency_hz": 20000, "resolution_bits": 12})

        self.assertIn("VALUE_NOT_ALLOWED", {issue.code for issue in unsupported.errors})
        self.assertTrue(compatible.can_generate)
        self.assertIn("PWM_FREQUENCY_RESOLUTION_INCOMPATIBLE", {issue.code for issue in incompatible.errors})
        self.assertFalse(incompatible.can_generate)


class PwmIntegratedPracticeTests(unittest.TestCase):
    def test_valid_adc1_to_pwm_configuration_generates_mapping_and_complete_trace(self) -> None:
        preview = template_engine.preview_code(
            INTEGRATED_PRACTICE,
            {
                "adc_pin": 34,
                "pwm_pin": 18,
                "adc_resolution_bits": 12,
                "frequency_hz": 5000,
                "pwm_resolution_bits": 8,
            },
        )

        self.assertTrue(preview.validation.can_generate)
        self.assertEqual(preview.validation.normalized_parameters["adc_unit"], "ADC1")
        self.assertEqual(preview.validation.normalized_parameters["adc_channel"], 6)
        self.assertIn("ADC1_CHANNEL_6", preview.files[0].content)
        self.assertIn("map_adc_to_pwm", preview.files[0].content)
        self.assertIn("GPIO_NUM_18", preview.files[0].content)
        self.assertIn("ledc_update_duty", preview.files[0].content)
        trace_parameters = {item.parameter for item in preview.trace}
        self.assertTrue({"adc_pin", "adc_resolution_bits", "scaling", "pwm_pin", "frequency_hz", "pwm_resolution_bits", "pwm_output"}.issubset(trace_parameters))

    def test_adc2_non_adc_and_invalid_pwm_are_blocked(self) -> None:
        cases = [
            ({"adc_pin": 4, "pwm_pin": 18}, "ADC2_NOT_SUPPORTED"),
            ({"adc_pin": 23, "pwm_pin": 18}, "PIN_NOT_ADC_COMPATIBLE"),
            ({"adc_pin": 34, "pwm_pin": 35}, "PIN_NOT_PWM_COMPATIBLE"),
        ]
        for parameters, expected_code in cases:
            with self.subTest(parameters=parameters):
                preview = template_engine.preview_code(INTEGRATED_PRACTICE, parameters)
                self.assertIn(expected_code, {issue.code for issue in preview.validation.errors})
                self.assertFalse(preview.validation.can_generate)
                self.assertEqual(preview.files, [])

    def test_adc_input_and_pwm_output_must_use_different_pins(self) -> None:
        preview = template_engine.preview_code(INTEGRATED_PRACTICE, {"adc_pin": 32, "pwm_pin": 32})

        self.assertIn("PINS_MUST_DIFFER", {issue.code for issue in preview.validation.errors})
        self.assertFalse(preview.validation.can_generate)


class PwmTutorContextTests(unittest.TestCase):
    def test_each_pwm_level_exposes_only_relevant_context(self) -> None:
        p1 = summarize_context(
            TutorContext(active_module="pwm", active_level="P1", duty_percent=50, pwm_frequency_hz=5000, pwm_resolution_bits=8)
        )
        p2 = summarize_context(
            TutorContext(active_module="pwm", active_level="P2", duty_percent=50, pwm_frequency_hz=5000, pwm_resolution_bits=10, pwm_levels=1024, pwm_raw_duty=512, pwm_pin=18)
        )
        p3 = summarize_context(
            TutorContext(active_module="pwm", active_level="P3", duty_percent=50, pwm_frequency_hz=5000, pwm_resolution_bits=8, pwm_raw_duty=128, pwm_pin=18, adc_pin=34, adc_unit="ADC1", adc_channel="ADC1_CHANNEL_6", adc_resolution_bits=12, normalized_input=50, adc_raw_value=2048)
        )

        self.assertIn("Duty: 50.0%", p1)
        self.assertNotIn("Frecuencia:", p1)
        self.assertNotIn("Resolución PWM:", p1)
        self.assertIn("Frecuencia: 5000 Hz", p2)
        self.assertIn("Niveles PWM: 1024", p2)
        self.assertNotIn("Entrada ADC1:", p2)
        self.assertIn("Entrada ADC1: GPIO 34", p3)
        self.assertIn("Unidad/canal: ADC1 / ADC1_CHANNEL_6", p3)
        self.assertIn("PWM raw adaptado: 128", p3)

    def test_misconception_rules_do_not_cross_pwm_levels(self) -> None:
        p1 = TutorContext(active_module="pwm", active_level="P1")
        p2 = TutorContext(active_module="pwm", active_level="P2")
        p3 = TutorContext(active_module="pwm", active_level="P3")

        self.assertEqual(find_rule("50 % es voltaje medio", "concept_explanation", p1)["id"], "P1-M2")
        self.assertIsNone(find_rule("50 % es voltaje medio", "concept_explanation", p2))
        self.assertEqual(find_rule("más frecuencia más brillo", "concept_explanation", p2)["id"], "P2-M2")
        self.assertIsNone(find_rule("más frecuencia más brillo", "concept_explanation", p3))
        self.assertEqual(find_rule("ADC genera PWM", "concept_explanation", p3)["id"], "P3-M1")
        self.assertIsNone(find_rule("ADC genera PWM", "concept_explanation", p1))

    def test_validation_rules_discriminate_pwm_fields(self) -> None:
        context = TutorContext(
            active_module="pwm",
            active_level="P2",
            validation_issues=[ValidationIssue(code="VALUE_NOT_ALLOWED", field="pwm_resolution_bits", message="Error")],
        )
        self.assertEqual(find_rule("Explica este error", "validation_error_explanation", context)["id"], "RESOLUTION_NOT_ALLOWED")


class PwmTutorFallbackTests(unittest.IsolatedAsyncioTestCase):
    async def test_missing_local_model_keeps_p3_specific_response_available(self) -> None:
        request = TutorRequest(
            message="¿Cómo funciona la cadena?",
            context=TutorContext(
                active_module="pwm",
                active_level="P3",
                adc_pin=34,
                pwm_pin=18,
                adc_raw_value=2048,
                duty_percent=50,
                pwm_raw_duty=128,
            ),
        )
        unavailable_model = AsyncMock(return_value=None)
        test_settings = SimpleNamespace(llm_enabled=True, max_response_words=180, llm_provider="llamacpp")
        with (
            patch("app.services.tutor.tutor_orchestrator.llama_cpp_client.chat", unavailable_model),
            patch("app.services.tutor.tutor_orchestrator.settings", test_settings),
            patch("app.services.tutor.tutor_orchestrator.evidence_service.log_evidence"),
        ):
            response = await answer_tutor(request)

        unavailable_model.assert_awaited_once()
        self.assertFalse(response.used_llm)
        self.assertEqual(response.source, "retrieval")
        self.assertIn("ADC raw 2048", response.answer)
        self.assertIn("PWM raw 128", response.answer)


if __name__ == "__main__":
    unittest.main()
