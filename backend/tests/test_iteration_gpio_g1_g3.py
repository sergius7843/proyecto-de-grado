import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from app.models.tutor_models import TutorContext, TutorRequest
from app.services import template_engine, validation_engine
from app.services.tutor.prompt_builder import summarize_context
from app.services.tutor.rule_engine import find_rule
from app.services.tutor.tutor_orchestrator import answer_tutor


class GpioPracticeTests(unittest.TestCase):
    def test_output_rejects_input_only_pin_and_accepts_output_pin(self) -> None:
        invalid = validation_engine.validate_practice("gpio_led_output_basic", {"pin": 34})
        valid = validation_engine.validate_practice("gpio_led_output_basic", {"pin": 23})

        self.assertEqual(invalid.status, "error")
        self.assertFalse(invalid.can_generate)
        self.assertIn("PIN_INPUT_ONLY_FOR_OUTPUT", {issue.code for issue in invalid.errors})
        self.assertEqual(valid.status, "valid")
        self.assertTrue(valid.can_generate)

    def test_pullup_practice_generates_input_configuration(self) -> None:
        preview = template_engine.preview_code("gpio_button_input_pullup", {"pin": 23})

        self.assertTrue(preview.validation.can_generate)
        self.assertTrue(preview.files)
        self.assertIn("GPIO_MODE_INPUT", preview.files[0].content)
        self.assertIn("GPIO_PULLUP_ONLY", preview.files[0].content)

    def test_internal_pullup_rejects_input_only_pin_but_external_input_allows_it(self) -> None:
        internal_pullup = validation_engine.validate_practice("gpio_button_input_pullup", {"pin": 34})
        external_resistor = validation_engine.validate_practice("gpio_button_input_basic", {"pin": 34})

        self.assertIn("PIN_NO_INTERNAL_PULLUP", {issue.code for issue in internal_pullup.errors})
        self.assertFalse(internal_pullup.can_generate)
        self.assertEqual(external_resistor.status, "valid")
        self.assertTrue(external_resistor.can_generate)


class GpioTutorContextTests(unittest.TestCase):
    def test_each_gpio_level_exposes_only_its_relevant_context(self) -> None:
        g1 = summarize_context(TutorContext(active_module="gpio", active_level="G1", selected_mode="output"))
        g2 = summarize_context(
            TutorContext(
                active_module="gpio",
                active_level="G2",
                connection_type="active_low",
                gpio_state="LOW",
                student_prediction="on",
                expected_component_state="on",
            )
        )
        g3 = summarize_context(
            TutorContext(
                active_module="gpio",
                active_level="G3",
                input_mode="input_pullup",
                button_state="pressed",
                expected_reading="LOW",
            )
        )

        self.assertIn("Modo seleccionado: output", g1)
        self.assertNotIn("Tipo de conexión", g1)
        self.assertNotIn("Modo de entrada", g1)
        self.assertIn("Tipo de conexión: active_low", g2)
        self.assertIn("Estado esperado del componente: on", g2)
        self.assertNotIn("Modo de entrada", g2)
        self.assertIn("Modo de entrada: input_pullup", g3)
        self.assertIn("Lectura esperada: LOW", g3)
        self.assertNotIn("Tipo de conexión", g3)

    def test_misconception_rules_do_not_cross_gpio_levels(self) -> None:
        g1 = TutorContext(active_module="gpio", active_level="G1")
        g2 = TutorContext(active_module="gpio", active_level="G2")
        g3 = TutorContext(active_module="gpio", active_level="G3")

        self.assertIsNone(find_rule("HIGH siempre enciende", "concept_explanation", g1))
        self.assertEqual(find_rule("HIGH siempre enciende", "concept_explanation", g2)["id"], "G2-M1")
        self.assertIsNone(find_rule("pull-up convierte en salida", "concept_explanation", g2))
        self.assertEqual(find_rule("pull-up convierte en salida", "concept_explanation", g3)["id"], "G3-M2")


class GpioTutorFallbackTests(unittest.IsolatedAsyncioTestCase):
    async def test_missing_local_model_keeps_basic_response_available(self) -> None:
        request = TutorRequest(
            message="¿Cómo funciona este nivel?",
            context=TutorContext(
                active_module="gpio",
                active_level="G2",
                connection_type="active_low",
                gpio_state="LOW",
                expected_component_state="on",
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
        self.assertIn("activa en HIGH", response.answer)
        self.assertIn("activa en LOW", response.answer)


if __name__ == "__main__":
    unittest.main()
