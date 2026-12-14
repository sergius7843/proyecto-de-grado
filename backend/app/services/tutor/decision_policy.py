from dataclasses import dataclass

from app.models.tutor_models import RetrievedKnowledge, TutorContext, TutorHistoryTurn, TutorSource
from app.services.tutor.code_trace_matcher import match_code_trace
from app.services.tutor.response_builder import fallback_response
from app.services.tutor.retriever import retrieve
from app.services.tutor.rule_engine import find_rule
from app.services.tutor.text_utils import normalize_text


@dataclass(frozen=True)
class DecisionResult:
    answer: str
    source: TutorSource
    decision_type: str
    suggested_actions: list[str]
    related_concepts: list[str]
    retrieved: list[RetrievedKnowledge]
    rule_id: str | None = None
    allow_llm: bool = True
    fallback_used: bool = False


def _concepts(retrieved: list[RetrievedKnowledge]) -> list[str]:
    concepts: list[str] = []
    for item in retrieved:
        label = item.topic.replace("_", " ").strip()
        if label and label not in concepts:
            concepts.append(label)
    return concepts[:5]


def decide(
    question: str,
    intent: str,
    context: TutorContext,
    history: list[TutorHistoryTurn] | None = None,
) -> DecisionResult:
    retrieved = retrieve(question, context, intent, history, top_k=5) if intent != "out_of_scope" else []
    fallback_answer, fallback_actions = fallback_response(intent, context, question, retrieved, history)
    text = normalize_text(question)

    if intent == "out_of_scope":
        rule = find_rule(question, intent, context)
        return DecisionResult(
            answer=rule["base_response"] if rule else fallback_answer,
            source="rule" if rule else "fallback", decision_type="scope_rejection",
            suggested_actions=rule.get("suggested_actions", fallback_actions) if rule else fallback_actions,
            related_concepts=[], retrieved=[], rule_id=rule["id"] if rule else None,
            allow_llm=False, fallback_used=rule is None,
        )

    if any(phrase in text for phrase in ("genera codigo", "hazme codigo", "escribe codigo", "programa completo")):
        rule = next((item for item in [find_rule(question, "code_explanation", context)] if item and item["id"] == "TUTOR_CANNOT_GENERATE_FREE_CODE"), None)
        if rule:
            return DecisionResult(
                answer=rule["base_response"], source="rule", decision_type="safety_rule",
                suggested_actions=rule.get("suggested_actions", []), related_concepts=rule.get("related_concepts", []),
                retrieved=retrieved, rule_id=rule["id"], allow_llm=False,
            )

    if intent == "validation_error_explanation":
        rule = find_rule(question, intent, context)
        if rule:
            return DecisionResult(
                answer=rule["base_response"], source="rule", decision_type="technical_validation",
                suggested_actions=rule.get("suggested_actions", []), related_concepts=rule.get("related_concepts", []),
                retrieved=retrieved, rule_id=rule["id"], allow_llm=rule.get("can_use_llm_rewrite", False),
            )

    rule = find_rule(question, intent, context)
    if rule and rule.get("match_type") in {"recent_misconception", "lexical", "safety"}:
        return DecisionResult(
            answer=rule["base_response"], source="rule", decision_type=rule["match_type"],
            suggested_actions=rule.get("suggested_actions", []), related_concepts=rule.get("related_concepts", []),
            retrieved=retrieved, rule_id=rule["id"], allow_llm=rule.get("can_use_llm_rewrite", True),
        )

    if intent == "code_explanation":
        trace_match = match_code_trace(question, context.code_trace)
        if trace_match:
            item = trace_match.item
            return DecisionResult(
                answer=f"{item.code_reference} aparece porque configuraste {item.label} con valor {item.value}. {item.explanation}",
                source="code_trace", decision_type="code_trace",
                suggested_actions=["Revisar la relación configuración-código"],
                related_concepts=["trazabilidad configuración código"], retrieved=retrieved,
                allow_llm=True,
            )

    best = next((item for item in retrieved if item.source not in {"knowledge_graph", "tutor_rule"}), None)
    if best:
        retrieved_answer = best.text
        if (
            context.active_module == "pwm" and context.active_level == "P3"
            and context.adc_raw_value is not None and context.pwm_raw_duty is not None
        ):
            retrieved_answer += f" En el estado actual, ADC raw {context.adc_raw_value} se adapta a PWM raw {context.pwm_raw_duty}."
        return DecisionResult(
            answer=retrieved_answer, source="retrieval", decision_type="retrieval",
            suggested_actions=fallback_actions, related_concepts=_concepts(retrieved), retrieved=retrieved,
            allow_llm=True,
        )

    return DecisionResult(
        answer=fallback_answer, source="fallback", decision_type="fallback",
        suggested_actions=fallback_actions, related_concepts=_concepts(retrieved), retrieved=retrieved,
        allow_llm=True, fallback_used=True,
    )
