import type { PracticeSessionState } from "../types/practice";
import type { ModuleId } from "../types/session";
import type { TutorChatMessage, TutorHistoryTurn } from "../types/tutor";


export function newTutorId(prefix: "session" | "practice" | "request" | "context") {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${random}`;
}

export function emptyPracticeSession(): PracticeSessionState {
  return { selectedPracticeParameters: {} };
}

export function practiceScopeIsCurrent(
  practice: PracticeSessionState,
  module: ModuleId | null,
  level: string,
  view: string
) {
  return Boolean(
    view === "practice-configurator" &&
      practice.selectedPracticeId &&
      practice.practiceSessionId &&
      practice.module === module &&
      practice.level === level
  );
}

export function expirePracticeForNavigation(
  practice: PracticeSessionState,
  nextModule: ModuleId | null,
  nextLevel: string,
  nextView: string
): PracticeSessionState {
  if (!practice.selectedPracticeId) return practice;
  return practiceScopeIsCurrent(practice, nextModule, nextLevel, nextView) ? practice : emptyPracticeSession();
}

export function buildTutorHistory(messages: TutorChatMessage[]): TutorHistoryTurn[] {
  const turns: TutorHistoryTurn[] = [];
  let pendingUser: string | undefined;
  for (const message of messages) {
    if (message.role === "user") pendingUser = message.content;
    else if (pendingUser) {
      turns.push({ user: pendingUser, assistant: message.content });
      pendingUser = undefined;
    }
  }
  return turns.slice(-3);
}
