import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from app.api.routes_pins import list_pins
from app.models.tutor_models import TutorContext, TutorRequest
from app.services import template_engine, validation_engine
from app.services.tutor.prompt_builder import summarize_context
from app.services.tutor.rule_engine import find_rule
from app.services.tutor.tutor_orchestrator import answer_tutor


ADC_PRACTICE = "adc_potentiometer_read_basic"


class AdcPinAndPracticeTests(unittest.TestCase):
    def test_pin_catalog_exposes_adc1_mapping_for_gpio34(self) -> None:
        gpio34 = next(pin for pin in list_pins() if pin.get("gpio") == 34)

        self.assertEqual(gpio34["adcUnit"], "ADC1")
        self.assertEqual(gpio34["adcChannel"], 6)
        self.assertEqual(gpio34["adcChannelMacro"], "ADC1_CHANNEL_6")
        self.assertTrue(gpio34["inputOnly"])

    def test_valid_adc1_configuration_enriches_mapping_and_generates_code(self) -> None:
        preview = template_engine.preview_code(
            ADC_PRACTICE,
            {"pin": 34, "resolution_bits": 10, "attenuation": "ADC_ATTEN_DB_11"},
        )

        self.assertEqual(preview.validation.status, "valid")
        self.assertTrue(preview.validation.can_generate)
        self.assertEqual(preview.validation.normalized_parameters["adc_unit"], "ADC1")
        self.assertEqual(preview.validation.normalized_parameters["adc_channel"], 6)
        self.assertEqual(preview.validation.normalized_parameters["adc_channel_macro"], "ADC1_CHANNEL_6")
        self.assertIn("ADC_WIDTH_BIT_10", preview.files[0].content)
        self.assertIn("adc1_get_raw(ADC_CHANNEL_SELECTED)", preview.files[0].content)
        self.assertIn("GPIO 34 → ADC1 → ADC1_CHANNEL_6", preview.trace[0].value)
        self.assertNotIn("attenuation", {item.parameter for item in preview.trace})

    def test_pin_without_adc_is_rejected_and_never_generates_code(self) -> None:
        preview = template_engine.preview_code(ADC_PRACTICE, {"pin": 23})

        self.assertEqual(preview.validation.status, "error")
        self.assertIn("PIN_NOT_ADC_COMPATIBLE", {issue.code for issue in preview.validation.errors})
        self.assertFalse(preview.validation.can_generate)
        self.assertEqual(preview.files, [])
        self.assertEqual(preview.trace, [])

    def test_adc2_remains_visible_but_is_rejected_for_formal_practice(self) -> None:
        gpio4 = next(pin for pin in list_pins() if pin.get("gpio") == 4)
        preview = template_engine.preview_code(ADC_PRACTICE, {"pin": 4})

        self.assertEqual(gpio4["adcUnit"], "ADC2")
        self.assertIn("ADC2_NOT_SUPPORTED", {issue.code for issue in preview.validation.errors})
        self.assertFalse(preview.validation.can_generate)
        self.assertEqual(preview.files, [])

    def test_only_supported_resolution_options_are_accepted(self) -> None:
        invalid = validation_engine.validate_practice(ADC_PRACTICE, {"pin": 34, "resolution_bits": 8})
        valid = validation_engine.validate_practice(ADC_PRACTICE, {"pin": 34, "resolution_bits": 9})

        self.assertIn("VALUE_NOT_ALLOWED", {issue.code for issue in invalid.errors})
        self.assertFalse(invalid.can_generate)
        self.assertTrue(valid.can_generate)


class AdcTutorContextTests(unittest.TestCase):
    def test_each_adc_level_exposes_only_its_relevant_context(self) -> None:
        a1 = summarize_context(
            TutorContext(active_module="adc", active_level="A1", normalized_input=50, raw_value=2048)
        )
        a2 = summarize_context(
            TutorContext(
                active_module="adc",
                active_level="A2",
                normalized_input=50,
                raw_value=512,
                resolution_bits=10,
                adc_levels=1024,
                digital_min=0,
                digital_max=1023,
            )
        )
        a3 = summarize_context(
            TutorContext(
                active_module="adc",
                active_level="A3",
                selected_pin=34,
                adc_unit="ADC1",
                adc_channel="ADC1_CHANNEL_6",
                resolution_bits=12,
            )
        )

        self.assertIn("Entrada normalizada: 50.0%", a1)
        self.assertIn("Lectura raw didáctica: 2048", a1)
        self.assertNotIn("Resolución:", a1)
        self.assertNotIn("Canal ADC:", a1)
        self.assertIn("Cantidad de niveles: 1024", a2)
        self.assertIn("Rango digital: 0–1023", a2)
        self.assertNotIn("Pin seleccionado:", a2)
        self.assertIn("Pin seleccionado: GPIO 34", a3)
        self.assertIn("Canal ADC: ADC1_CHANNEL_6", a3)
        self.assertNotIn("Entrada normalizada:", a3)

    def test_misconception_rules_do_not_cross_adc_levels(self) -> None:
        a1 = TutorContext(active_module="adc", active_level="A1")
        a2 = TutorContext(active_module="adc", active_level="A2")
        a3 = TutorContext(active_module="adc", active_level="A3")

        self.assertEqual(find_rule("raw es voltaje", "concept_explanation", a1)["id"], "A1-M1")
        self.assertIsNone(find_rule("raw es voltaje", "concept_explanation", a2))
        self.assertEqual(find_rule("12 bits son 12 valores", "concept_explanation", a2)["id"], "A2-M2")
        self.assertIsNone(find_rule("12 bits son 12 valores", "concept_explanation", a3))
        self.assertEqual(find_rule("GPIO es igual al canal", "concept_explanation", a3)["id"], "A3-M2")
        self.assertIsNone(find_rule("GPIO es igual al canal", "concept_explanation", a1))


class AdcTutorFallbackTests(unittest.IsolatedAsyncioTestCase):
    async def test_missing_local_model_keeps_level_specific_a2_response_available(self) -> None:
        request = TutorRequest(
            message="¿Cómo represento esta entrada?",
            context=TutorContext(
                active_module="adc",
                active_level="A2",
                normalized_input=50,
                raw_value=512,
                resolution_bits=10,
                adc_levels=1024,
                digital_min=0,
                digital_max=1023,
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
        self.assertEqual(response.source, "fallback")
        self.assertIn("10 bits", response.answer)
        self.assertIn("1024 niveles", response.answer)
        self.assertIn("no aumentan el voltaje", response.answer)


if __name__ == "__main__":
    unittest.main()
