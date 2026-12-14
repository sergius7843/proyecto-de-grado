import tempfile
import unittest
import json
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from app.models.codegen_models import CodeTraceItem
from app.models.tutor_models import TutorArtifactScope, TutorContext, TutorHistoryTurn, TutorRequest
from app.models.validation_models import ValidationIssue
from app.services.tutor.context_guard import validate_context
from app.services.tutor.intent_classifier import classify_intent
from app.services.tutor.knowledge_graph_service import traverse_graph
from app.services.tutor.llama_cpp_client import LlamaCppClient
from app.services.tutor.output_guard import validate_output
from app.services.tutor.prompt_builder import build_user_prompt
from app.services.tutor.retriever import retrieve
from app.services.tutor.rule_engine import list_rules
from app.services.tutor.settings import TutorSettings
from app.services.tutor.tutor_orchestrator import answer_tutor


DISABLED_SETTINGS = SimpleNamespace(llm_enabled=False, use_llm=False, max_response_words=180, llm_provider="llamacpp")


def scoped_context(module: str, level: str, practice_id: str, **updates) -> TutorContext:
    session_id = "practice-test"
    return TutorContext(
        active_module=module,
        active_level=level,
        active_practice_id=practice_id,
        practice_session_id=session_id,
        artifact_scope=TutorArtifactScope(
            module=module, level=level, practice_id=practice_id, practice_session_id=session_id
        ),
        **updates,
    )


class ContextIdentityTests(unittest.TestCase):
    def test_stale_pwm_artifacts_are_removed_in_adc(self) -> None:
        stale = TutorContext(
            active_module="adc", active_level="A2",
            active_practice_id="pwm_led_brightness_basic", practice_session_id="old-pwm",
            artifact_scope=TutorArtifactScope(
                module="pwm", level="P2", practice_id="pwm_led_brightness_basic", practice_session_id="old-pwm"
            ),
            selected_parameters={"frequency_hz": 5000}, validation_status="error",
            validation_issues=[ValidationIssue(code="VALUE_OUT_OF_RANGE", field="frequency_hz", message="PWM inválido")],
            code_trace=[CodeTraceItem(parameter="frequency_hz", label="Frecuencia", value="5000", code_reference="LEDC_TIMER", explanation="PWM")],
        )
        result = validate_context(stale)
        self.assertIn("stale_practice_artifacts", result.discarded)
        self.assertIsNone(result.context.validation_status)
        self.assertEqual(result.context.validation_issues, [])
        self.assertEqual(result.context.code_trace, [])

    def test_stale_adc_artifacts_are_removed_in_gpio_and_practice_change(self) -> None:
        stale = TutorContext(
            active_module="gpio", active_level="G3",
            active_practice_id="gpio_button_input_pullup", practice_session_id="new-gpio",
            artifact_scope=TutorArtifactScope(
                module="adc", level="A3", practice_id="adc_potentiometer_read_basic", practice_session_id="old-adc"
            ),
            selected_parameters={"pin": 34},
            code_trace=[CodeTraceItem(parameter="adc_channel", label="Canal ADC", value="6", code_reference="ADC1_CHANNEL_6", explanation="ADC")],
        )
        result = validate_context(stale)
        self.assertIsNone(result.context.active_practice_id)
        self.assertEqual(result.context.selected_parameters, {})
        self.assertEqual(result.context.code_trace, [])

    def test_validation_state_does_not_force_validation_intent(self) -> None:
        context = scoped_context(
            "adc", "A3", "adc_potentiometer_read_basic",
            validation_status="error",
            validation_issues=[ValidationIssue(code="PIN_NOT_ADC_COMPATIBLE", field="pin", message="Pin inválido")],
        )
        self.assertEqual(classify_intent("¿Qué es ADC?", context), "concept_explanation")


class DeterministicAnswerTests(unittest.IsolatedAsyncioTestCase):
    async def _answer(self, message: str, context: TutorContext, history=None):
        with (
            patch("app.services.tutor.tutor_orchestrator.settings", DISABLED_SETTINGS),
            patch("app.services.tutor.tutor_orchestrator.evidence_service.log_evidence"),
        ):
            return await answer_tutor(TutorRequest(message=message, context=context, history=history or []))

    async def test_a2_1023_and_4095_questions_have_different_answers_without_llm(self) -> None:
        context = TutorContext(active_module="adc", active_level="A2", resolution_bits=10, adc_levels=1024, digital_max=1023)
        maximum = await self._answer("¿Por qué el máximo es 1023?", context)
        volts = await self._answer("¿4095 significa voltios?", context)
        self.assertIn("2^10", maximum.answer)
        self.assertIn("1023", maximum.answer)
        self.assertIn("no significa voltios", volts.answer.lower())
        self.assertNotEqual(maximum.answer, volts.answer)

    async def test_raw_term_has_specific_controlled_answer_without_llm(self) -> None:
        context = TutorContext(active_module="adc", active_level="A1")
        adc = await self._answer("¿Qué es el ADC?", context)
        raw = await self._answer("¿Qué es raw?", context)
        self.assertIn("sin procesar", raw.answer.lower())
        self.assertIn("lectura directa", raw.answer.lower())
        self.assertNotEqual(adc.answer, raw.answer)

    async def test_stale_pwm_validation_never_leaks_into_adc_answer(self) -> None:
        context = TutorContext(
            active_module="adc", active_level="A2",
            active_practice_id="pwm_led_brightness_basic", practice_session_id="old",
            artifact_scope=TutorArtifactScope(module="pwm", level="P2", practice_id="pwm_led_brightness_basic", practice_session_id="old"),
            validation_status="error",
            validation_issues=[ValidationIssue(code="VALUE_OUT_OF_RANGE", field="frequency_hz", message="Frecuencia PWM inválida")],
        )
        response = await self._answer("Explica el error", context)
        self.assertNotIn("frecuencia", response.answer.lower())
        self.assertNotIn("pwm", response.answer.lower())
        self.assertTrue(any("artefactos" in limitation for limitation in response.limitations))

    async def test_code_trace_matches_duty_not_frequency(self) -> None:
        context = scoped_context(
            "pwm", "P2", "pwm_led_brightness_basic",
            code_trace=[
                CodeTraceItem(parameter="frequency_hz", label="Frecuencia PWM", value="5000", code_reference=".freq_hz = 5000", explanation="Configura ciclos por segundo."),
                CodeTraceItem(parameter="duty_percent", label="Duty", value="50", code_reference="ledc_set_duty(..., 128)", explanation="Actualiza el tiempo en HIGH."),
            ],
        )
        response = await self._answer("¿Dónde aparece el duty en el código?", context)
        self.assertEqual(response.source, "code_trace")
        self.assertIn("ledc_set_duty", response.answer)
        self.assertNotIn("freq_hz", response.answer)
        self.assertEqual(response.decision_type, "code_trace")

    async def test_code_trace_routes_frequency_and_pwm_pin_by_full_aliases(self) -> None:
        context = scoped_context(
            "pwm", "P2", "pwm_led_brightness_basic",
            code_trace=[
                CodeTraceItem(parameter="frequency_hz", label="Frecuencia PWM", value="5000", code_reference=".freq_hz = 5000", explanation="Configura ciclos por segundo."),
                CodeTraceItem(parameter="pwm_pin", label="Pin PWM", value="18", code_reference=".gpio_num = 18", explanation="Selecciona la salida."),
            ],
        )
        frequency = await self._answer("¿Dónde se configura la frecuencia?", context)
        pin = await self._answer("¿Dónde aparece el pin PWM?", context)
        self.assertIn("freq_hz", frequency.answer)
        self.assertIn("gpio_num", pin.answer)
        self.assertEqual(frequency.source, "code_trace")
        self.assertEqual(pin.source, "code_trace")

    async def test_out_of_scope_never_calls_llm(self) -> None:
        enabled = SimpleNamespace(llm_enabled=True, use_llm=True, max_response_words=180, llm_provider="llamacpp")
        chat = AsyncMock(return_value="respuesta indebida")
        with (
            patch("app.services.tutor.tutor_orchestrator.settings", enabled),
            patch("app.services.tutor.tutor_orchestrator.llama_cpp_client.chat", chat),
            patch("app.services.tutor.tutor_orchestrator.evidence_service.log_evidence"),
        ):
            response = await answer_tutor(TutorRequest(message="¿Qué es la fotosíntesis?", context=TutorContext(active_module="adc", active_level="A2")))
        chat.assert_not_awaited()
        self.assertEqual(response.intent, "out_of_scope")

    async def test_football_is_out_of_scope_and_response_tracks_current_context(self) -> None:
        response = await self._answer("Háblame de fútbol.", TutorContext(context_id="ctx-current", active_module="pwm", active_level="P1"))
        self.assertEqual(response.intent, "out_of_scope")
        self.assertEqual(response.context_id, "ctx-current")
        self.assertNotIn("duty", response.answer.lower())

    async def test_evidence_records_decision_and_current_fingerprint(self) -> None:
        logger = MagicMock()
        request = TutorRequest(
            request_id="req-current",
            message="¿Qué es ADC?",
            context=TutorContext(context_id="ctx-current", active_module="adc", active_level="A1"),
        )
        with (
            patch("app.services.tutor.tutor_orchestrator.settings", DISABLED_SETTINGS),
            patch("app.services.tutor.tutor_orchestrator.evidence_service.log_evidence", logger),
        ):
            response = await answer_tutor(request)
        record = logger.call_args.args[0]
        self.assertEqual(record.context_id, "ctx-current")
        self.assertEqual(record.request_id, "req-current")
        self.assertEqual(record.intent, response.intent)
        self.assertEqual(record.decision_source, response.source)
        self.assertEqual(record.retrieved_item_ids, response.retrieved_sources)

    async def test_short_follow_up_uses_recent_domain_turn(self) -> None:
        context = TutorContext(active_module="pwm", active_level="P1", duty_percent=50)
        history = [TutorHistoryTurn(user="¿Qué es duty?", assistant="Es la proporción del ciclo en HIGH.")]
        response = await self._answer("¿Y eso por qué?", context, history)
        self.assertNotEqual(response.intent, "out_of_scope")
        self.assertRegex(response.answer.lower(), r"duty|high|ciclo")


class RetrievalAndGraphTests(unittest.TestCase):
    def test_rules_are_preserved_and_decision_json_is_real_retrieval_input(self) -> None:
        self.assertEqual(len(list_rules()), 53)
        hits = retrieve("¿Qué significa duty y frecuencia?", TutorContext(active_module="pwm", active_level="P2"), "concept_explanation")
        self.assertTrue(any(hit.source in {"controlled_content", "decision_knowledge", "tutor_rule"} for hit in hits))

    def test_explicit_corpus_has_traceable_metadata(self) -> None:
        corpus_path = Path(__file__).parents[1] / "app" / "data" / "tutor_knowledge.json"
        corpus = json.loads(corpus_path.read_text(encoding="utf-8"))
        required = {"id", "module", "level", "practice_id", "topic", "type", "keywords", "aliases", "text", "priority"}
        self.assertTrue(corpus)
        self.assertTrue(all(required <= set(item) for item in corpus))

    def test_normal_adc_retrieval_excludes_pwm(self) -> None:
        hits = retrieve("¿Por qué el máximo es 1023?", TutorContext(active_module="adc", active_level="A2"), "concept_explanation")
        self.assertTrue(hits)
        self.assertFalse(any(hit.module == "pwm" or "pwm" in hit.id for hit in hits))

    def test_retrieval_matrix_covers_adc_pwm_integration_and_pullup(self) -> None:
        cases = [
            ("resolución y niveles", TutorContext(active_module="adc", active_level="A2"), "adc"),
            ("qué hace el duty", TutorContext(active_module="pwm", active_level="P1"), "duty"),
            ("relación entre ADC y PWM", TutorContext(active_module="pwm", active_level="P3"), "adc_pwm"),
            ("cómo funciona INPUT_PULLUP", TutorContext(active_module="gpio", active_level="G3"), "pullup"),
        ]
        for question, context, expected in cases:
            with self.subTest(question=question):
                hits = retrieve(question, context, "comparison" if "relación" in question else "concept_explanation")
                joined = " ".join(f"{hit.id} {hit.topic} {hit.text}" for hit in hits).lower()
                self.assertIn(expected, joined.replace(" ", "_"))

    def test_graph_traverses_two_hops_without_cycles_and_keeps_provenance(self) -> None:
        hits = traverse_graph(["adc"], TutorContext(active_module="adc", active_level="A2"), "concept_explanation", max_depth=2)
        self.assertTrue(any(hit["depth"] == 2 for hit in hits))
        self.assertTrue(all(len(path := hit["path"]) == len(set(path)) for hit in hits))
        self.assertTrue(all(hit["provenance"].startswith("knowledge_graph:") for hit in hits))
        one_hop = traverse_graph(["adc_resolution"], TutorContext(active_module="adc", active_level="A2"), "concept_explanation", max_depth=1)
        self.assertTrue(one_hop)
        self.assertTrue(all(hit["depth"] == 1 for hit in one_hop))
        resolution_hops = traverse_graph(["adc_resolution"], TutorContext(active_module="adc", active_level="A2"), "concept_explanation", max_depth=2)
        self.assertTrue(any(hit["id"] == "digital_range" and hit["depth"] == 2 for hit in resolution_hops))
        scoped = traverse_graph(["adc"], TutorContext(active_module="adc", active_level="A2"), "concept_explanation", max_depth=2)
        self.assertFalse(any(hit["id"] in {"pwm", "duty_cycle", "frequency"} for hit in scoped))

    def test_prompt_has_all_structured_sections_and_provenance(self) -> None:
        context = TutorContext(active_module="adc", active_level="A2")
        hits = retrieve("máximo 1023", context, "concept_explanation")
        prompt = build_user_prompt("¿Por qué 1023?", context, "concept_explanation", hits, ["10 bits crean 1024 niveles"], [])
        for section in ("SCOPE", "CURRENT CONTEXT", "RECENT HISTORY", "RETRIEVED KNOWLEDGE", "CONTROLLED FACTS", "QUESTION", "TASK"):
            self.assertIn(section, prompt)
        self.assertIn("procedencia:", prompt)
        self.assertNotIn("Respuesta base controlada", prompt)


class OutputGuardTests(unittest.TestCase):
    def test_guard_rejects_free_code_scope_mix_pin_hallucination_and_contradictions(self) -> None:
        adc = TutorContext(active_module="adc", active_level="A2")
        pwm = TutorContext(active_module="pwm", active_level="P2")
        self.assertFalse(validate_output("```c\nvoid app_main(void) {}\n```", pwm, "code_explanation", max_words=180).accepted)
        self.assertFalse(validate_output("El duty PWM cambia la lectura ADC.", adc, "concept_explanation", max_words=180).accepted)
        self.assertFalse(validate_output("Usa GPIO 99 como salida PWM.", pwm, "concept_explanation", max_words=180).accepted)
        self.assertFalse(validate_output("PWM es analógico y genera un voltaje analógico.", pwm, "concept_explanation", max_words=180).accepted)
        self.assertFalse(validate_output("Al aumentar la frecuencia permanece HIGH durante más tiempo.", pwm, "concept_explanation", max_words=180).accepted)
        self.assertFalse(validate_output("Una señal de 2.5 volts entrega un raw de 1023.", adc, "concept_explanation", max_words=180).accepted)
        self.assertFalse(validate_output("Con 2.5V el raw será 1023.", adc, "concept_explanation", max_words=180).accepted)
        self.assertTrue(validate_output("El duty indica la proporción del ciclo en HIGH.", pwm, "concept_explanation", max_words=180).accepted)


class LlamaLifecycleTests(unittest.IsolatedAsyncioTestCase):
    async def test_health_is_truthful_when_local_artifacts_are_missing(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            config = TutorSettings(llm_model_path=Path(temp_dir) / "missing.gguf", llama_server_path=Path(temp_dir) / "missing.exe")
            client = LlamaCppClient(config)
            health = await client.health()
        self.assertFalse(health["ready"])
        self.assertIn("No se encontró", health["detail"])

    async def test_lazy_server_starts_once_is_reused_and_shuts_down(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            executable = root / "llama-server.exe"
            model = root / "model.gguf"
            executable.touch()
            model.touch()
            config = TutorSettings(llm_model_path=model, llama_server_path=executable, llm_startup_timeout_seconds=1)
            client = LlamaCppClient(config)
            process = MagicMock()
            process.poll.return_value = None
            with (
                patch.object(client, "_probe_health", AsyncMock(side_effect=[False, False, True, True])),
                patch("app.services.tutor.llama_cpp_client.subprocess.Popen", return_value=process) as popen,
            ):
                self.assertTrue(await client.ensure_ready())
                self.assertTrue(await client.ensure_ready())
                popen.assert_called_once()
                client.shutdown()
            process.terminate.assert_called_once()

    async def test_timeout_invalid_json_and_empty_output_return_none(self) -> None:
        config = TutorSettings()
        for failure in (TimeoutError("timeout"), ValueError("json inválido")):
            client = LlamaCppClient(config)
            with (
                patch.object(client, "ensure_ready", AsyncMock(return_value=True)),
                patch.object(client, "_request_completion", AsyncMock(side_effect=failure)),
            ):
                self.assertIsNone(await client.chat("system", "user"))
        client = LlamaCppClient(config)
        with (
            patch.object(client, "ensure_ready", AsyncMock(return_value=True)),
            patch.object(client, "_request_completion", AsyncMock(return_value=None)),
        ):
            self.assertIsNone(await client.chat("system", "user"))

    async def test_orchestrator_accepts_valid_llm_and_falls_back_on_guard_failures(self) -> None:
        enabled = SimpleNamespace(llm_enabled=True, max_response_words=30, llm_provider="llamacpp")
        context = TutorContext(active_module="adc", active_level="A2")
        with patch("app.services.tutor.tutor_orchestrator.settings", enabled), patch("app.services.tutor.tutor_orchestrator.evidence_service.log_evidence"):
            with patch("app.services.tutor.tutor_orchestrator.llama_cpp_client.chat", AsyncMock(return_value="Con 10 bits hay 1024 niveles, numerados de 0 a 1023.")):
                valid = await answer_tutor(TutorRequest(message="¿Por qué el máximo es 1023?", context=context))
            self.assertTrue(valid.used_llm)
            self.assertEqual(valid.guard_status, "accepted")

            rejected_outputs = [
                "El duty PWM es la respuesta principal.",
                "Usa GPIO 99 para leer ADC.",
                "```c\nvoid app_main(void) {}\n```",
                " ".join(["palabra"] * 40),
            ]
            for output in rejected_outputs:
                with self.subTest(output=output[:20]), patch("app.services.tutor.tutor_orchestrator.llama_cpp_client.chat", AsyncMock(return_value=output)):
                    response = await answer_tutor(TutorRequest(message="¿Por qué el máximo es 1023?", context=context))
                    self.assertFalse(response.used_llm)
                    self.assertTrue(response.guard_status.startswith("rejected_"))
                    self.assertIn("1023", response.answer)


if __name__ == "__main__":
    unittest.main()
