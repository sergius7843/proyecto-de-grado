import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { shuffleOptions } from "../../app/shuffleOptions";
import { logEvidence } from "../../services/evidenceApi";
import type { EvaluationQuestion } from "../../types/learning";
import type { LevelId, Peripheral } from "../../types/session";

type MiniEvaluationProps = {
  question: EvaluationQuestion;
  result?: "passed" | "review";
  onPass: (moduleId: Peripheral, levelId: LevelId) => void;
  onReview: (moduleId: Peripheral, levelId: LevelId) => void;
};

export function MiniEvaluation({ question, result, onPass, onReview }: MiniEvaluationProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const shuffledOptions = useMemo(() => shuffleOptions(question.options), [question]);

  useEffect(() => {
    setSelectedOptionId(null);
    setChecked(false);
  }, [question.id]);

  const isCorrect = selectedOptionId === question.correctOptionId;
  const showFeedback = checked && selectedOptionId;

  function checkAnswer() {
    if (!selectedOptionId) return;
    setChecked(true);

    if (selectedOptionId === question.correctOptionId) {
      onPass(question.moduleId, question.levelId);
      logEvidence({
        event_type: "evaluation_passed",
        mode: "student",
        module: question.moduleId,
        level: question.levelId,
        evaluation_result: "passed"
      }).catch(() => undefined);
    } else {
      onReview(question.moduleId, question.levelId);
      logEvidence({
        event_type: "evaluation_review",
        mode: "student",
        module: question.moduleId,
        level: question.levelId,
        evaluation_result: "review",
        difficulty_tags: ["needs_tutor_help"]
      }).catch(() => undefined);
    }
  }

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2 text-lab-primary">
            <HelpCircle size={19} aria-hidden="true" />
            <p className="text-sm font-semibold uppercase tracking-[0.08em]">Mini evaluación</p>
          </div>
          <h3 className="text-lg font-semibold text-text-primary">Antes de avanzar</h3>
          <p className="mt-2 text-sm leading-6 text-text-secondary">{question.prompt}</p>
        </div>
        {result ? (
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              result === "passed" ? "bg-lab-successSoft text-lab-success" : "bg-lab-warningSoft text-lab-warning"
            }`}
          >
            {result === "passed" ? "Nivel completado" : "Requiere repaso"}
          </span>
        ) : null}
      </div>

      <div className="space-y-2">
        {shuffledOptions.map((option) => {
          const isSelected = selectedOptionId === option.id;

          return (
            <label
              key={option.id}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${
                isSelected ? "border-lab-primary bg-lab-primarySoft" : "border-border-soft bg-app-subtle hover:border-border-strong"
              }`}
            >
              <input
                type="radio"
                name={question.id}
                value={option.id}
                checked={isSelected}
                onChange={() => {
                  setSelectedOptionId(option.id);
                  setChecked(false);
                }}
                className="mt-1 accent-blue-600"
              />
              <span className="leading-6 text-text-primary">{option.text}</span>
            </label>
          );
        })}
      </div>

      {showFeedback ? (
        <div
          className={`mt-4 rounded-xl border p-4 ${
            isCorrect ? "border-lab-successSoft bg-lab-successSoft" : "border-lab-warningSoft bg-lab-warningSoft"
          }`}
        >
          <div className={`mb-2 flex items-center gap-2 ${isCorrect ? "text-lab-success" : "text-lab-warning"}`}>
            {isCorrect ? <CheckCircle2 size={18} aria-hidden="true" /> : <XCircle size={18} aria-hidden="true" />}
            <p className="font-semibold text-text-primary">{isCorrect ? "Respuesta correcta" : "Necesita repaso"}</p>
          </div>
          <p className="text-sm leading-6 text-text-secondary">
            {isCorrect ? question.feedbackCorrect : question.feedbackIncorrect}
          </p>
          {!isCorrect ? (
            <p className="mt-2 text-sm leading-6 text-text-secondary">
              Sugerencia: {question.reviewHint} También puedes usar las preguntas sugeridas del Asistente.
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={checkAnswer}
          disabled={!selectedOptionId}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-lab-primary px-4 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <CheckCircle2 size={16} aria-hidden="true" />
          Comprobar respuesta
        </button>
        <button
          type="button"
          onClick={() => {
            setSelectedOptionId(null);
            setChecked(false);
          }}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-soft bg-white px-4 text-sm font-semibold text-text-secondary transition hover:border-border-strong hover:text-text-primary"
        >
          <RotateCcw size={16} aria-hidden="true" />
          Intentar de nuevo
        </button>
      </div>
    </section>
  );
}
