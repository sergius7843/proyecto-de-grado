from dataclasses import dataclass
from datetime import datetime, timezone

from app.models.tutor_models import TutorContext, TutorHistoryTurn
from app.services import practice_service


LEVEL_MODULE_PREFIX = {"S": "signals", "G": "gpio", "A": "adc", "P": "pwm"}
PRACTICE_LEVEL_OVERRIDES = {"pwm_led_brightness_basic": {"P1", "P2"}}


@dataclass(frozen=True)
class ContextValidation:
    context: TutorContext
    discarded: tuple[str, ...]


def _level_is_coherent(module: str | None, level: str | None) -> bool:
    if module is None or level is None or not level:
        return True
    expected_module = LEVEL_MODULE_PREFIX.get(level[0].upper())
    return expected_module is None or expected_module == module


def _practice_scope_is_current(context: TutorContext) -> bool:
    scope = context.artifact_scope
    if not context.active_practice_id or not context.practice_session_id or scope is None:
        return False
    if (
        scope.module != context.active_module
        or scope.level != context.active_level
        or scope.practice_id != context.active_practice_id
        or scope.practice_session_id != context.practice_session_id
    ):
        return False
    practice = practice_service.get_practice(context.active_practice_id)
    if practice is None or practice.peripheral != context.active_module:
        return False
    allowed_levels = PRACTICE_LEVEL_OVERRIDES.get(practice.id, {practice.level})
    return context.active_level in allowed_levels


def _valid_captured_at(value: str) -> str:
    try:
        datetime.fromisoformat(value.replace("Z", "+00:00"))
        return value
    except (TypeError, ValueError):
        return datetime.now(timezone.utc).isoformat()


def validate_context(context: TutorContext) -> ContextValidation:
    updates: dict[str, object] = {"captured_at": _valid_captured_at(context.captured_at)}
    discarded: list[str] = []

    if not _level_is_coherent(context.active_module, context.active_level):
        updates["active_level"] = None
        discarded.append("incoherent_level")

    if context.recent_error and len(context.recent_error) >= 2:
        error_module = LEVEL_MODULE_PREFIX.get(context.recent_error[0].upper())
        if error_module and error_module != context.active_module:
            updates["recent_error"] = None
            discarded.append("incoherent_recent_error")

    if not _practice_scope_is_current(context):
        if any(
            [
                context.active_practice_id,
                context.practice_session_id,
                context.validation_status,
                context.validation_issues,
                context.generated_files,
                context.code_trace,
                context.selected_parameters,
            ]
        ):
            discarded.append("stale_practice_artifacts")
        updates.update(
            {
                "active_practice_id": None,
                "practice_session_id": None,
                "artifact_scope": None,
                "practice_tutor_hints": [],
                "practice_related_concepts": [],
                "selected_parameters": {},
                "validation_status": None,
                "validation_issues": [],
                "generated_files": [],
                "code_trace": [],
            }
        )
    else:
        practice = practice_service.get_practice(context.active_practice_id or "")
        if practice:
            updates["practice_tutor_hints"] = list(practice.tutor_hints)
            updates["practice_related_concepts"] = list(practice.related_concepts)

    if context.active_module in {"signals", "gpio"}:
        updates.update(
            {
                "normalized_input": None,
                "raw_value": None,
                "resolution_bits": None,
                "adc_levels": None,
                "digital_min": None,
                "digital_max": None,
                "adc_unit": None,
                "adc_channel": None,
                "duty_percent": None,
                "pwm_frequency_hz": None,
                "pwm_resolution_bits": None,
                "pwm_levels": None,
                "pwm_raw_duty": None,
                "pwm_pin": None,
                "adc_pin": None,
                "adc_resolution_bits": None,
                "adc_raw_value": None,
            }
        )
    elif context.active_module == "adc":
        updates.update(
            {
                "duty_percent": None,
                "pwm_frequency_hz": None,
                "pwm_resolution_bits": None,
                "pwm_levels": None,
                "pwm_raw_duty": None,
                "pwm_pin": None,
                "adc_pin": None,
                "adc_resolution_bits": None,
                "adc_raw_value": None,
            }
        )
    elif context.active_module == "pwm" and context.active_level != "P3":
        updates.update(
            {
                "adc_pin": None,
                "adc_resolution_bits": None,
                "adc_raw_value": None,
                "adc_unit": None,
                "adc_channel": None,
                "normalized_input": None,
            }
        )

    return ContextValidation(context=context.model_copy(update=updates), discarded=tuple(discarded))


def sanitize_history(history: list[TutorHistoryTurn]) -> list[TutorHistoryTurn]:
    sanitized: list[TutorHistoryTurn] = []
    for turn in history[-3:]:
        user = turn.user.strip()[:600]
        assistant = turn.assistant.strip()[:1200]
        if user and assistant:
            sanitized.append(TutorHistoryTurn(user=user, assistant=assistant))
    return sanitized
