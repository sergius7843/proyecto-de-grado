import type { FormativeActivity } from "../../types/learning";

export type FormativeAnswer = string | string[] | number | Record<string, string> | null;

export function initialAnswerFor(activity: FormativeActivity): FormativeAnswer {
  if (activity.type === "classification") return activity.mode === "select-digital" ? [] : {};
  if (activity.type === "slider_target") return activity.min;
  if (activity.type === "matching") return {};
  if (activity.type === "sequence_order") return activity.items.map((item) => item.id);
  return null;
}

export function isAnswerComplete(activity: FormativeActivity, answer: FormativeAnswer) {
  if (activity.type === "classification") {
    if (activity.mode === "select-digital") return Array.isArray(answer) && answer.length > 0;
    return !Array.isArray(answer) && typeof answer === "object" && answer !== null && Object.keys(answer).length === activity.items.length;
  }
  if (activity.type === "matching") {
    return !Array.isArray(answer) && typeof answer === "object" && answer !== null && Object.keys(answer).length === activity.pairs.length;
  }
  if (activity.type === "sequence_order") return Array.isArray(answer) && answer.length === activity.items.length;
  if (activity.type === "slider_target") return typeof answer === "number";
  return typeof answer === "string" && answer.length > 0;
}

export function evaluateFormativeActivity(activity: FormativeActivity, answer: FormativeAnswer) {
  if (activity.type === "classification") {
    if (activity.mode === "select-digital") {
      if (!Array.isArray(answer)) return false;
      const expected = activity.items.filter((item) => item.category === "digital").map((item) => item.id).sort();
      return [...answer].sort().join("|") === expected.join("|");
    }
    if (!answer || Array.isArray(answer) || typeof answer !== "object") return false;
    return activity.items.every((item) => answer[item.id] === item.category);
  }
  if (activity.type === "binary_prediction") return answer === activity.expectedAnswer;
  if (activity.type === "slider_target") {
    return typeof answer === "number" && answer >= activity.targetMin && answer <= activity.targetMax;
  }
  if (activity.type === "matching") {
    if (!answer || Array.isArray(answer) || typeof answer !== "object") return false;
    return activity.pairs.every((pair) => answer[pair.id] === pair.correctOptionId);
  }
  if (activity.type === "sequence_order") {
    return Array.isArray(answer) && answer.join("|") === activity.correctOrder.join("|");
  }
  if (activity.type === "pin_selection") return answer === activity.requiredCapability;
  if (activity.type === "single_choice") return answer === activity.correctOptionId;
  return answer === activity.correctOptionId;
}
