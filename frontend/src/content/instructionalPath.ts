import type { InstructionalModule } from "../types/learning";
import type { LevelProgress, ModuleId } from "../types/session";
import { learningModules } from "./modules";
import { signalsModule } from "./signals";
import { gpioModule } from "./gpio";
import { adcModule } from "./adc";
import { pwmModule } from "./pwm";

export type InstructionalPathModule = Pick<InstructionalModule, "id" | "title" | "subtitle" | "description"> & {
  color: "signals" | "gpio" | "adc" | "pwm";
  levels: Array<{ id: string; shortTitle: string }>;
};

export const instructionalPath: InstructionalPathModule[] = [
  { ...signalsModule, color: "signals", levels: signalsModule.levels.map(({ id, shortTitle }) => ({ id, shortTitle })) },
  { ...gpioModule, color: "gpio", levels: gpioModule.levels.map(({ id, shortTitle }) => ({ id, shortTitle })) },
  { ...adcModule, color: "adc", levels: adcModule.levels.map(({ id, shortTitle }) => ({ id, shortTitle })) },
  { ...pwmModule, color: "pwm", levels: pwmModule.levels.map(({ id, shortTitle }) => ({ id, shortTitle })) },
  ...learningModules.filter((module) => module.id !== "gpio" && module.id !== "adc" && module.id !== "pwm").map((module) => ({
    id: module.id,
    title: module.title,
    subtitle: module.subtitle,
    description: module.description,
    color: module.color,
    levels: module.levels.map(({ id, shortTitle }) => ({ id, shortTitle }))
  }))
];

export function getPathModule(moduleId: ModuleId) {
  return instructionalPath.find((module) => module.id === moduleId);
}

export function getFirstLevelId(moduleId: ModuleId) {
  return getPathModule(moduleId)?.levels[0]?.id;
}

export function getNextLevelId(moduleId: ModuleId, levelId: string) {
  const levels = getPathModule(moduleId)?.levels ?? [];
  const index = levels.findIndex((level) => level.id === levelId);
  return index >= 0 ? levels[index + 1]?.id : undefined;
}

export function calculateOverallProgress(
  evaluationResults: Record<string, "passed" | "review">,
  levelProgress: Record<string, LevelProgress>
) {
  const completed = instructionalPath.reduce((total, module) => {
    return total + module.levels.filter((level) => {
      const key = `${module.id}-${level.id}`;
      if (module.id === "signals" || module.id === "gpio" || module.id === "adc" || module.id === "pwm") {
        return ["completed", "completed_with_support"].includes(levelProgress[key]?.status);
      }
      return evaluationResults[key] === "passed";
    }).length;
  }, 0);
  const totalLevels = instructionalPath.reduce((total, module) => total + module.levels.length, 0);
  return totalLevels ? Math.round((completed / totalLevels) * 100) : 0;
}
