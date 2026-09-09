import unittest

from app.models.tutor_models import TutorContext
from app.models.validation_models import ValidationIssue
from app.services import template_engine, validation_engine
from app.services.tutor.prompt_builder import summarize_context
from app.services.tutor.rule_engine import find_rule


ADC_PRACTICE = "adc_potentiometer_read_basic"


class AdcPolicyTests(unittest.TestCase):
    def test_adc2_is_blocked_and_cannot_generate_code(self) -> None:
        validation = validation_engine.validate_practice(ADC_PRACTICE, {"pin": 4})
        preview = template_engine.preview_code(ADC_PRACTICE, {"pin": 4})

        self.assertEqual(validation.status, "error")
        self.assertFalse(validation.can_generate)
        self.assertIn("ADC2_NOT_SUPPORTED", {issue.code for issue in validation.errors})
        self.assertEqual(preview.files, [])
        self.assertEqual(preview.trace, [])

    def test_adc1_remains_valid_and_generates_adc1_channel(self) -> None:
        validation = validation_engine.validate_practice(ADC_PRACTICE, {"pin": 34})
        preview = template_engine.preview_code(ADC_PRACTICE, {"pin": 34})

        self.assertEqual(validation.status, "valid")
        self.assertTrue(validation.can_generate)
        self.assertTrue(preview.files)
        self.assertIn("ADC1_CHANNEL_6", preview.files[0].content)


class TutorRuleDiscriminationTests(unittest.TestCase):
    def _rule_for(self, code: str, field: str) -> str | None:
        context = TutorContext(
            active_module="pwm",
            active_level="I",
            validation_issues=[ValidationIssue(code=code, field=field, message="Error de prueba")],
        )
        rule = find_rule("Explica este error", "validation_error_explanation", context)
        return rule["id"] if rule else None

    def test_value_out_of_range_uses_the_field(self) -> None:
        self.assertEqual(self._rule_for("VALUE_OUT_OF_RANGE", "duty_percent"), "DUTY_OUT_OF_RANGE")
        self.assertEqual(self._rule_for("VALUE_OUT_OF_RANGE", "frequency_hz"), "FREQUENCY_OUT_OF_RANGE")

    def test_value_not_allowed_only_selects_resolution_rule_for_resolution(self) -> None:
        self.assertEqual(self._rule_for("VALUE_NOT_ALLOWED", "resolution_bits"), "RESOLUTION_NOT_ALLOWED")
        self.assertIsNone(self._rule_for("VALUE_NOT_ALLOWED", "attenuation"))


class SignalsTutorContextTests(unittest.TestCase):
    def test_s1_context_is_accepted_and_prompt_is_conceptual_only(self) -> None:
        context = TutorContext(
            active_module="signals",
            active_level="S1",
            objective="distinguish_digital_analog",
            current_concept="digital_vs_analog",
            recent_error="S1-M1",
        )

        summary = summarize_context(context)
        rule = find_rule("Dame una pista", "practice_hint", context)

        self.assertIn("Objetivo: distinguish_digital_analog", summary)
        self.assertNotIn("Práctica:", summary)
        self.assertNotIn("Pin seleccionado:", summary)
        self.assertNotIn("Trazabilidad", summary)
        self.assertEqual(rule["id"], "S1-M1")

    def test_s2_context_and_misconception_are_supported(self) -> None:
        context = TutorContext(
            active_module="signals",
            active_level="S2",
            objective="interpret_physical_vs_digital_representation",
            current_concept="physical_signal_vs_digital_value",
            recent_error="S2-M2",
        )

        summary = summarize_context(context)
        rule = find_rule("¿Qué debo repasar?", "review_suggestion", context)

        self.assertIn("Nivel: S2", summary)
        self.assertIn("Concepto actual: physical_signal_vs_digital_value", summary)
        self.assertEqual(rule["id"], "S2-M2")


if __name__ == "__main__":
    unittest.main()
