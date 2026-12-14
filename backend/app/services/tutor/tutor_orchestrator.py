from app.models.evidence_models import EvidenceRecord
from app.models.tutor_models import (
    CodeExplanationRequest,
    TutorContext,
    TutorRequest,
    TutorResponse,
    ValidationExplanationRequest,
)
from app.models.validation_models import ValidationIssue
from app.services import evidence_service
from app.services.tutor import intent_classifier
from app.services.tutor.context_guard import sanitize_history, validate_context
from app.services.tutor.decision_policy import DecisionResult, decide
from app.services.tutor.llama_cpp_client import llama_cpp_client
from app.services.tutor.output_guard import validate_output
from app.services.tutor.prompt_builder import SYSTEM_PROMPT, build_user_prompt
from app.services.tutor.response_builder import limit_words
from app.services.tutor.settings import settings


def _difficulty_tags(context: TutorContext, intent: str) -> list[str]:
    tags: list[str] = []
    issue_codes = {issue.code for issue in context.validation_issues}
    invalid_codes = {
        "PIN_NOT_ADC_COMPATIBLE", "ADC2_NOT_SUPPORTED", "PIN_NOT_PWM_COMPATIBLE",
        "PIN_INPUT_ONLY_FOR_OUTPUT", "PIN_NO_INTERNAL_PULLUP",
    }
    if issue_codes & invalid_codes:
        tags.append("selects_invalid_pin")
    if context.active_module == "pwm" and intent in {"concept_explanation", "practice_hint"}:
        tags.append("confuses_frequency_duty")
    if context.active_module == "adc" and intent in {"concept_explanation", "practice_hint"}:
        tags.append("confuses_digital_analog")
    if intent in {"practice_hint", "validation_error_explanation", "code_explanation"}:
        tags.append("needs_tutor_help")
    return tags


def _controlled_facts(context: TutorContext) -> list[str]:
    facts: list[str] = []
    if context.validation_status:
        facts.append(f"Estado de validación actual: {context.validation_status}.")
    facts.extend(f"Validación {issue.code}: {issue.message}" for issue in context.validation_issues[:3])
    if context.selected_pin is not None:
        facts.append(f"Pin seleccionado por el usuario: GPIO {context.selected_pin}.")
    return facts


def _log_interaction(
    request: TutorRequest,
    context: TutorContext,
    intent: str,
    decision: DecisionResult,
    *,
    used_llm: bool,
    guard_status: str,
    fallback_used: bool,
) -> None:
    evidence_service.log_evidence(EvidenceRecord(
        event_type="tutor_ask",
        mode=context.mode,
        module=context.active_module,
        level=context.active_level,
        practice_id=context.active_practice_id,
        selected_parameters=context.selected_parameters,
        validation_status=context.validation_status,
        tutor_interactions=1,
        tutor_used_llm=used_llm,
        difficulty_tags=_difficulty_tags(context, intent),
        context_id=context.context_id,
        request_id=request.request_id,
        intent=intent,
        decision_source=decision.source,
        retrieved_item_ids=[item.id for item in decision.retrieved],
        llm_provider=getattr(settings, "llm_provider", "llamacpp") if used_llm else None,
        guard_status=guard_status,
        fallback_used=fallback_used,
    ))


async def answer_tutor(request: TutorRequest) -> TutorResponse:
    validated = validate_context(request.context)
    context = validated.context
    history = sanitize_history(request.history)
    intent = intent_classifier.classify_intent(request.message, context, history)
    decision = decide(request.message, intent, context, history)

    answer = limit_words(decision.answer, settings.max_response_words)
    used_llm = False
    guard_status = "not_run"
    fallback_used = decision.fallback_used
    llm_enabled = getattr(settings, "llm_enabled", getattr(settings, "use_llm", False))
    if llm_enabled and decision.allow_llm:
        candidate = await llama_cpp_client.chat(
            SYSTEM_PROMPT,
            build_user_prompt(
                request.message,
                context,
                intent,
                decision.retrieved,
                _controlled_facts(context),
                history,
            ),
        )
        if candidate:
            guarded = validate_output(candidate, context, intent, max_words=settings.max_response_words)
            guard_status = guarded.status
            if guarded.accepted:
                answer = candidate.strip()
                used_llm = True
            else:
                fallback_used = True
        else:
            guard_status = "not_run_unavailable"

    _log_interaction(
        request, context, intent, decision, used_llm=used_llm,
        guard_status=guard_status, fallback_used=fallback_used,
    )
    limitations: list[str] = []
    if intent == "out_of_scope":
        limitations.append("Fuera del alcance definido para el asistente.")
    if validated.discarded:
        limitations.append("Se ignoraron artefactos incompatibles o vencidos del contexto anterior.")

    return TutorResponse(
        answer=answer,
        intent=intent,
        source=decision.source,
        related_concepts=decision.related_concepts,
        suggested_actions=decision.suggested_actions,
        used_llm=used_llm,
        limitations=limitations,
        provider=getattr(settings, "llm_provider", "llamacpp"),
        rule_id=decision.rule_id,
        retrieved_sources=[item.id for item in decision.retrieved],
        context_id=context.context_id,
        request_id=request.request_id,
        guard_status=guard_status,
        decision_type=decision.decision_type,
        fallback_used=fallback_used,
    )


async def hint(request: TutorRequest) -> TutorResponse:
    return await answer_tutor(request.model_copy(update={"message": f"Dame una pista. {request.message}"}))


async def explain_validation(request: ValidationExplanationRequest) -> TutorResponse:
    context = request.context
    if not context.validation_issues:
        context = context.model_copy(update={
            "validation_issues": [ValidationIssue(
                code=request.validation_code,
                field=None,
                message="Hay una validación que necesita explicación.",
            )]
        })
    return await answer_tutor(TutorRequest(
        message=f"Explica el error de validación {request.validation_code}",
        context=context,
        history=request.history,
        request_id=request.request_id,
    ))


async def explain_code(request: CodeExplanationRequest) -> TutorResponse:
    return await answer_tutor(TutorRequest(
        message=request.question,
        context=request.context,
        history=request.history,
        request_id=request.request_id,
    ))
