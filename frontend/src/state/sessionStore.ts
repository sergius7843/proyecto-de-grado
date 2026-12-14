import { useEffect, useMemo, useState } from "react";
import { calculateOverallProgress, getFirstLevelId, getNextLevelId } from "../content/instructionalPath";
import type { CodeTraceItem, GeneratedFile, PracticeValidationResult } from "../types/practice";
import type { AdcLearningState, AppMode, AppView, GpioLearningState, LevelId, ModuleId, Peripheral, PinFilter, PwmLearningState, SessionState } from "../types/session";
import { emptyPracticeSession, expirePracticeForNavigation, newTutorId } from "./tutorLifecycle";

const STORAGE_KEY = "esp32-lab-tutor-session";

const defaultSession: SessionState = {
  sessionId: newTutorId("session"),
  contextVersion: 1,
  mode: null,
  view: "home",
  activeModule: "signals",
  activeLevel: "S1",
  pinFilter: "gpio",
  selectedPinId: null,
  progress: 0,
  unlockedLevels: {
    signals: ["S1"],
    gpio: ["G1"],
    adc: ["A1"],
    pwm: ["P1"]
  },
  evaluationResults: {},
  levelProgress: {
    "signals-S1": { status: "not_started", attempts: 0 },
    "signals-S2": { status: "not_started", attempts: 0 },
    "gpio-G1": { status: "not_started", attempts: 0 },
    "gpio-G2": { status: "not_started", attempts: 0 },
    "gpio-G3": { status: "not_started", attempts: 0 },
    "adc-A1": { status: "not_started", attempts: 0 },
    "adc-A2": { status: "not_started", attempts: 0 },
    "adc-A3": { status: "not_started", attempts: 0 },
    "pwm-P1": { status: "not_started", attempts: 0 },
    "pwm-P2": { status: "not_started", attempts: 0 },
    "pwm-P3": { status: "not_started", attempts: 0 }
  },
  gpioLearning: {
    selectedMode: "output",
    gpioState: "LOW",
    connectionType: "active_high",
    predictionRevealed: false,
    inputMode: "none",
    buttonState: "free"
  },
  adcLearning: {
    normalizedInput: 50,
    predictionRevealed: false,
    resolutionBits: 12
  },
  pwmLearning: {
    dutyPercent: 50,
    frequencyHz: 5000,
    resolutionBits: 8,
    predictionRevealed: false,
    pwmPinId: "gpio18",
    adcPinId: "gpio34"
  },
  practiceSession: emptyPracticeSession()
};

function ensureLevelUnlocked(levels: LevelId[], level: LevelId) {
  return levels.includes(level) ? levels : [...levels, level];
}

function moduleFromPracticeId(practiceId: string): Peripheral | null {
  if (practiceId.startsWith("gpio_")) return "gpio";
  if (practiceId.startsWith("adc_")) return "adc";
  if (practiceId.startsWith("pwm_")) return "pwm";
  return null;
}

function levelFromPracticeId(practiceId: string): LevelId {
  if (practiceId === "gpio_button_input_pullup") return "G3";
  if (practiceId.startsWith("gpio_")) return "G1";
  if (practiceId.startsWith("adc_")) return "A3";
  if (practiceId === "pwm_adc_led_control") return "P3";
  if (practiceId === "pwm_led_brightness_basic") return "P2";
  return "I";
}

function readSession(): SessionState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSession;
    const stored = JSON.parse(raw) as Partial<SessionState>;
    const legacyGpioLevels = stored.unlockedLevels?.gpio ?? [];
    const hasGpioMatrix = legacyGpioLevels.some((level) => level.startsWith("G"));
    const migratedGpioLevels = hasGpioMatrix
      ? legacyGpioLevels
      : [
          "G1",
          ...(legacyGpioLevels.includes("II") || stored.evaluationResults?.["gpio-I"] === "passed" ? ["G2"] : []),
          ...(legacyGpioLevels.includes("III") || stored.evaluationResults?.["gpio-II"] === "passed" ? ["G3"] : [])
        ];
    const legacyAdcLevels = stored.unlockedLevels?.adc ?? [];
    const hasAdcMatrix = legacyAdcLevels.some((level) => level.startsWith("A"));
    const migratedAdcLevels = hasAdcMatrix
      ? legacyAdcLevels
      : [
          "A1",
          ...(legacyAdcLevels.includes("II") || stored.evaluationResults?.["adc-I"] === "passed" ? ["A2"] : []),
          ...(legacyAdcLevels.includes("III") || stored.evaluationResults?.["adc-II"] === "passed" ? ["A3"] : [])
        ];
    const legacyPwmLevels = stored.unlockedLevels?.pwm ?? [];
    const hasPwmMatrix = legacyPwmLevels.some((level) => level.startsWith("P"));
    const migratedPwmLevels = hasPwmMatrix
      ? legacyPwmLevels
      : [
          "P1",
          ...(legacyPwmLevels.includes("II") || stored.evaluationResults?.["pwm-I"] === "passed" ? ["P2"] : []),
          ...(legacyPwmLevels.includes("III") || stored.evaluationResults?.["pwm-II"] === "passed" ? ["P3"] : [])
        ];
    const migratedLevelProgress = {
      ...defaultSession.levelProgress,
      ...stored.levelProgress
    };
    if (!hasGpioMatrix) {
      (["I", "II", "III"] as const).forEach((legacyLevel, index) => {
        if (stored.evaluationResults?.[`gpio-${legacyLevel}`] === "passed") {
          migratedLevelProgress[`gpio-G${index + 1}`] = {
            status: "completed",
            attempts: 0
          };
        }
      });
    }
    if (!hasAdcMatrix) {
      (["I", "II", "III"] as const).forEach((legacyLevel, index) => {
        if (stored.evaluationResults?.[`adc-${legacyLevel}`] === "passed") {
          migratedLevelProgress[`adc-A${index + 1}`] = {
            status: "completed",
            attempts: 0
          };
        }
      });
    }
    if (!hasPwmMatrix) {
      (["I", "II", "III"] as const).forEach((legacyLevel, index) => {
        if (stored.evaluationResults?.[`pwm-${legacyLevel}`] === "passed") {
          migratedLevelProgress[`pwm-P${index + 1}`] = { status: "completed", attempts: 0 };
        }
      });
    }
    const gpioLegacyLevelMap: Record<string, string> = { I: "G1", II: "G2", III: "G3" };
    const adcLegacyLevelMap: Record<string, string> = { I: "A1", II: "A2", III: "A3" };
    const pwmLegacyLevelMap: Record<string, string> = { I: "P1", II: "P2", III: "P3" };
    const activeLevel = stored.activeLevel
      ? stored.activeModule === "gpio"
        ? gpioLegacyLevelMap[stored.activeLevel] ?? stored.activeLevel
        : stored.activeModule === "adc"
          ? adcLegacyLevelMap[stored.activeLevel] ?? stored.activeLevel
          : stored.activeModule === "pwm"
            ? pwmLegacyLevelMap[stored.activeLevel] ?? stored.activeLevel
          : stored.activeLevel
      : stored.activeLevel;

    const merged: SessionState = {
      ...defaultSession,
      ...stored,
      sessionId: stored.sessionId ?? newTutorId("session"),
      contextVersion: stored.contextVersion ?? 1,
      activeLevel: activeLevel ?? defaultSession.activeLevel,
      unlockedLevels: {
        ...defaultSession.unlockedLevels,
        ...stored.unlockedLevels,
        gpio: migratedGpioLevels,
        adc: migratedAdcLevels,
        pwm: migratedPwmLevels
      },
      evaluationResults: {
        ...defaultSession.evaluationResults,
        ...stored.evaluationResults
      },
      levelProgress: migratedLevelProgress,
      gpioLearning: {
        ...defaultSession.gpioLearning,
        ...stored.gpioLearning
      },
      adcLearning: {
        ...defaultSession.adcLearning,
        ...stored.adcLearning
      },
      pwmLearning: {
        ...defaultSession.pwmLearning,
        ...stored.pwmLearning
      },
      practiceSession: {
        ...defaultSession.practiceSession,
        ...stored.practiceSession,
        selectedPracticeParameters: {
          ...defaultSession.practiceSession.selectedPracticeParameters,
          ...stored.practiceSession?.selectedPracticeParameters
        }
      }
    };
    return {
      ...merged,
      progress: calculateOverallProgress(merged.evaluationResults, merged.levelProgress)
    };
  } catch {
    return defaultSession;
  }
}

export function useSessionStore() {
  const [session, setSession] = useState<SessionState>(() => readSession());

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }, [session]);

  const actions = useMemo(
    () => ({
      selectMode(mode: AppMode) {
        setSession((current) => ({
          ...current,
          contextVersion: current.contextVersion + 1,
          mode,
          view: "home",
          activeModule: mode === "student" ? "signals" : null,
          activeLevel: mode === "student" ? "S1" : "I",
          pinFilter: "gpio",
          practiceSession: emptyPracticeSession()
        }));
      },
      changeView(view: AppView, activeModule?: ModuleId | null) {
        setSession((current) => {
          const nextModule = activeModule === undefined ? current.activeModule : activeModule;
          const nextLevel = activeModule !== undefined && activeModule !== null && activeModule !== current.activeModule
            ? getFirstLevelId(activeModule) ?? current.activeLevel
            : current.activeLevel;
          return {
            ...current,
            contextVersion: current.contextVersion + 1,
            view,
            activeModule: nextModule,
            activeLevel: nextLevel,
            pinFilter: activeModule && activeModule !== "signals" ? activeModule : current.pinFilter,
            practiceSession: expirePracticeForNavigation(current.practiceSession, nextModule, nextLevel, view)
          };
        });
      },
      selectLevel(moduleId: ModuleId, levelId: LevelId, view?: AppView) {
        setSession((current) => {
          const nextView = view ?? (moduleId === "signals" ? "signals" : "module");
          return {
            ...current,
            contextVersion: current.contextVersion + 1,
            view: nextView,
            activeModule: moduleId,
            activeLevel: levelId,
            pinFilter: moduleId === "signals" ? current.pinFilter : moduleId,
            practiceSession: expirePracticeForNavigation(current.practiceSession, moduleId, levelId, nextView)
          };
        });
      },
      selectPin(pinId: string) {
        setSession((current) => ({ ...current, contextVersion: current.contextVersion + 1, selectedPinId: pinId }));
      },
      selectPractice(practiceId: string, initialParameters: Record<string, unknown> = {}) {
        const activeModule = moduleFromPracticeId(practiceId);
        setSession((current) => {
          const nextLevel = activeModule
            ? current.view === "module" && activeModule === current.activeModule
              ? current.activeLevel
              : levelFromPracticeId(practiceId)
            : current.activeLevel;
          return {
            ...current,
            contextVersion: current.contextVersion + 1,
            view: "practice-configurator",
            activeModule: activeModule ?? current.activeModule,
            activeLevel: nextLevel,
            pinFilter: activeModule ?? current.pinFilter,
            practiceSession: {
              selectedPracticeId: practiceId,
              practiceSessionId: newTutorId("practice"),
              module: activeModule ?? undefined,
              level: nextLevel,
              selectedPracticeParameters: initialParameters
            }
          };
        });
      },
      updatePracticeParameter(key: string, value: unknown) {
        setSession((current) => ({
          ...current,
          contextVersion: current.contextVersion + 1,
          practiceSession: {
            ...current.practiceSession,
            selectedPracticeParameters: {
              ...current.practiceSession.selectedPracticeParameters,
              [key]: value
            },
            validationResult: undefined,
            generatedFiles: undefined,
            codeTrace: undefined,
            lastGeneratedAt: undefined
          }
        }));
      },
      setPracticeValidation(validationResult: PracticeValidationResult) {
        setSession((current) => ({
          ...current,
          contextVersion: current.contextVersion + 1,
          practiceSession: {
            ...current.practiceSession,
            validationResult
          }
        }));
      },
      setGeneratedCode(files: GeneratedFile[], trace: CodeTraceItem[], validationResult: PracticeValidationResult) {
        setSession((current) => ({
          ...current,
          contextVersion: current.contextVersion + 1,
          practiceSession: {
            ...current.practiceSession,
            validationResult,
            generatedFiles: files,
            codeTrace: trace,
            lastGeneratedAt: new Date().toISOString()
          }
        }));
      },
      clearPracticeSession() {
        setSession((current) => ({
          ...current,
          contextVersion: current.contextVersion + 1,
          view: "practices",
          practiceSession: emptyPracticeSession()
        }));
      },
      setPinFilter(pinFilter: PinFilter) {
        setSession((current) => ({ ...current, pinFilter }));
      },
      updateGpioLearning(updates: Partial<GpioLearningState>) {
        setSession((current) => ({
          ...current,
          contextVersion: current.contextVersion + 1,
          gpioLearning: {
            ...current.gpioLearning,
            ...updates
          }
        }));
      },
      updateAdcLearning(updates: Partial<AdcLearningState>) {
        setSession((current) => ({
          ...current,
          contextVersion: current.contextVersion + 1,
          adcLearning: {
            ...current.adcLearning,
            ...updates
          }
        }));
      },
      updatePwmLearning(updates: Partial<PwmLearningState>) {
        setSession((current) => ({
          ...current,
          contextVersion: current.contextVersion + 1,
          pwmLearning: {
            ...current.pwmLearning,
            ...updates
          }
        }));
      },
      passEvaluation(moduleId: Peripheral, levelId: LevelId) {
        setSession((current) => {
          const evaluationKey = `${moduleId}-${levelId}`;
          const nextLevel = getNextLevelId(moduleId, levelId);
          const evaluationResults = {
            ...current.evaluationResults,
            [evaluationKey]: "passed" as const
          };

          return {
            ...current,
            evaluationResults,
            progress: calculateOverallProgress(evaluationResults, current.levelProgress),
            unlockedLevels: nextLevel
              ? {
                  ...current.unlockedLevels,
                  [moduleId]: ensureLevelUnlocked(current.unlockedLevels[moduleId], nextLevel)
                }
              : current.unlockedLevels
          };
        });
      },
      markEvaluationForReview(moduleId: Peripheral, levelId: LevelId) {
        setSession((current) => {
          const evaluationResults = {
            ...current.evaluationResults,
            [`${moduleId}-${levelId}`]: "review" as const
          };

          return {
            ...current,
            evaluationResults,
            progress: calculateOverallProgress(evaluationResults, current.levelProgress)
          };
        });
      },
      startInstructionalLevel(moduleId: ModuleId, levelId: LevelId) {
        setSession((current) => {
          const key = `${moduleId}-${levelId}`;
          const existing = current.levelProgress[key];
          if (existing && existing.status !== "not_started") return current;
          return {
            ...current,
            levelProgress: {
              ...current.levelProgress,
              [key]: { status: "in_progress", attempts: existing?.attempts ?? 0 }
            }
          };
        });
      },
      recordInstructionalAttempt(moduleId: ModuleId, levelId: LevelId, correct: boolean, misconceptionId?: string) {
        setSession((current) => {
          const key = `${moduleId}-${levelId}`;
          const existing = current.levelProgress[key];
          if (existing?.status === "completed" || existing?.status === "completed_with_support") return current;
          return {
            ...current,
            levelProgress: {
              ...current.levelProgress,
              [key]: {
                status: "in_progress",
                attempts: (existing?.attempts ?? 0) + 1,
                recentError: correct ? undefined : misconceptionId ?? "needs_review"
              }
            }
          };
        });
      },
      completeInstructionalLevel(moduleId: ModuleId, levelId: LevelId, withSupport: boolean) {
        setSession((current) => {
          const key = `${moduleId}-${levelId}`;
          const existing = current.levelProgress[key];
          if (existing?.status === "completed" || existing?.status === "completed_with_support") return current;
          const nextLevel = getNextLevelId(moduleId, levelId);
          const levelProgress = {
            ...current.levelProgress,
            [key]: {
              status: withSupport ? "completed_with_support" as const : "completed" as const,
              attempts: existing?.attempts ?? 0,
              recentError: existing?.recentError,
              completedAt: new Date().toISOString()
            }
          };
          return {
            ...current,
            levelProgress,
            progress: calculateOverallProgress(current.evaluationResults, levelProgress),
            unlockedLevels: nextLevel
              ? {
                  ...current.unlockedLevels,
                  [moduleId]: ensureLevelUnlocked(current.unlockedLevels[moduleId] ?? [], nextLevel)
                }
              : current.unlockedLevels
          };
        });
      },
      resetMode() {
        setSession((current) => ({
          ...defaultSession,
          selectedPinId: current.selectedPinId
        }));
      }
    }),
    []
  );

  return { session, ...actions };
}
