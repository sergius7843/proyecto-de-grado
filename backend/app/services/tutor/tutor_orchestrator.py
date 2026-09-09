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
from app.services.tutor import decision_tree_engine, intent_classifier, knowledge_graph_service, rule_engine
from app.services.tutor.ollama_client import ollama_client
from app.services.tutor.prompt_builder import SYSTEM_PROMPT, build_user_prompt
from app.services.tutor.response_builder import fallback_response, limit_words
from app.services.tutor.settings import settings


def _difficulty_tags(context: TutorContext, intent: str) -> list[str]:
    tags: list[str] = []
    issue_codes = {issue.code for issue in context.validation_issues}
    if "PIN_NOT_ADC_COMPATIBLE" in issue_codes or "ADC2_NOT_SUPPORTED" in issue_codes or "PIN_NOT_PWM_COMPATIBLE" in issue_codes or "PIN_INPUT_ONLY_FOR_OUTPUT" in issue_codes or "PIN_NO_INTERNAL_PULLUP" in issue_codes:
        tags.append("selects_invalid_pin")
    if context.active_module == "pwm" and intent in {"concept_explanation", "practice_hint"}:
        tags.append("confuses_frequency_duty")
    if context.active_module == "adc" and intent in {"concept_explanation", "practice_hint"}:
        tags.append("confuses_digital_analog")
    if intent in {"practice_hint", "validation_error_explanation", "code_explanation"}:
        tags.append("needs_tutor_help")
    return tags


async def _maybe_rewrite(
    question: str,
    base_response: str,
    intent: str,
    context: TutorContext,
    related_concepts: list[str],
    allow_llm: bool,
) -> tuple[str, bool, str]:
    if not settings.use_llm or not allow_llm:
        return base_response, False, "rule"

    rewritten = await ollama_client.chat(
        SYSTEM_PROMPT,
        build_user_prompt(question, context, intent, related_concepts, base_response),
    )
    if rewritten:
        return limit_words(rewritten, settings.max_response_words), True, "hybrid_rule_graph_llm"
    return base_response, False, "fallback"


async def answer_tutor(request: TutorRequest) -> TutorResponse:
    intent = intent_classifier.classify_intent(request.message, request.context)
    rule = rule_engine.find_rule(request.message, intent, request.context)
    tree_response = decision_tree_engine.evaluate_tree(request.message, intent, request.context)
    fallback, fallback_actions = fallback_response(intent, request.context)

    if rule:
        base_response = rule["base_response"]
        suggested_actions = rule.get("suggested_actions", [])
        allow_llm = rule.get("can_use_llm_rewrite", True)
        source = "rule"
    elif tree_response:
        base_response = tree_response
        suggested_actions = fallback_actions
        allow_llm = True
        source = "tree"
    else:
        base_response = fallback
        suggested_actions = fallback_actions
        allow_llm = intent != "out_of_scope"
        source = "fallback"

    issue_codes = [issue.code for issue in request.context.validation_issues]
    related_concepts = rule.get("related_concepts", []) if rule else knowledge_graph_service.related_concepts_for(request.context, intent, issue_codes)
    answer, used_llm, llm_source = await _maybe_rewrite(
        request.message,
        base_response,
        intent,
        request.context,
        related_concepts,
        allow_llm,
    )
    final_source = llm_source if used_llm else source

    evidence_service.log_evidence(
        EvidenceRecord(
            event_type="tutor_ask",
            mode=request.context.mode,
            module=request.context.active_module,
            level=request.context.active_level,
            practice_id=request.context.active_practice_id,
            selected_parameters=request.context.selected_parameters,
            validation_status=request.context.validation_status,
            tutor_interactions=1,
            tutor_used_llm=used_llm,
            difficulty_tags=_difficulty_tags(request.context, intent),
        )
    )

    return TutorResponse(
        answer=answer,
        intent=intent,
        source=final_source,
        related_concepts=related_concepts,
        suggested_actions=suggested_actions,
        used_llm=used_llm,
        limitations=[] if intent != "out_of_scope" else ["Fuera del alcance definido para el Asistente."],
    )


async def hint(request: TutorRequest) -> TutorResponse:
    request = request.model_copy(update={"message": f"Dame una pista. {request.message}"})
    response = await answer_tutor(request)
    response.intent = "practice_hint"
    return response


async def explain_validation(request: ValidationExplanationRequest) -> TutorResponse:
    context = request.context
    message = f"Explica el error de validación {request.validation_code}"
    if not context.validation_issues:
        context = context.model_copy(
            update={
                "validation_issues": [
                    ValidationIssue(
                        code=request.validation_code,
                        field=None,
                        message="Hay una validación que necesita explicación.",
                    )
                ]
            }
        )
    tutor_request = TutorRequest(message=message, context=context)
    return await answer_tutor(tutor_request)


async def explain_code(request: CodeExplanationRequest) -> TutorResponse:
    question = request.question.lower()
    matching_trace = None
    for item in request.context.code_trace:
        haystack = f"{item.parameter} {item.label} {item.value} {item.code_reference}".lower()
        if any(token in haystack for token in question.replace("¿", "").replace("?", "").split()):
            matching_trace = item
            break

    if matching_trace:
        base_response = f"{matching_trace.code_reference} aparece porque configuraste {matching_trace.label} con valor {matching_trace.value}. {matching_trace.explanation}"
        context = request.context
        related = knowledge_graph_service.related_concepts_for(context, "code_explanation")
        answer, used_llm, source = await _maybe_rewrite(
            request.question,
            base_response,
            "code_explanation",
            context,
            related,
            True,
        )
        evidence_service.log_evidence(
            EvidenceRecord(
                event_type="tutor_code_explanation",
                mode=context.mode,
                module=context.active_module,
                level=context.active_level,
                practice_id=context.active_practice_id,
                selected_parameters=context.selected_parameters,
                validation_status=context.validation_status,
                tutor_interactions=1,
                tutor_used_llm=used_llm,
                difficulty_tags=["needs_tutor_help"],
            )
        )
        return TutorResponse(
            answer=answer,
            intent="code_explanation",
            source=source,
            related_concepts=related,
            suggested_actions=["Revisar la trazabilidad configuración-código"],
            used_llm=used_llm,
        )

    return TutorResponse(
        answer="No encuentro esa relación en la trazabilidad de esta práctica. Revisa primero los parámetros configurados o consulta al docente si deseas analizar una parte más avanzada del código.",
        intent="code_explanation",
        source="rule",
        related_concepts=["Trazabilidad configuración-código"],
        suggested_actions=["Revisar parámetros configurados"],
        used_llm=False,
    )
