import type { PwmResolutionBits } from "../../types/session";

export const PWM_RESOLUTIONS: PwmResolutionBits[] = [8, 10, 12];

export function clampDuty(value: number) {
  return Math.min(100, Math.max(0, value));
}

export function clampFrequency(value: number) {
  return Math.min(20000, Math.max(100, value));
}

export function pwmLevelCount(bits: PwmResolutionBits) {
  return 2 ** bits;
}

export function pwmMaximum(bits: PwmResolutionBits) {
  return pwmLevelCount(bits) - 1;
}

export function pwmRawDuty(dutyPercent: number, bits: PwmResolutionBits) {
  return Math.round((clampDuty(dutyPercent) / 100) * pwmMaximum(bits));
}

export function adcInputToDuty(normalizedInput: number) {
  return Math.round(clampDuty(normalizedInput));
}

export function visibleCycleCount(frequencyHz: number) {
  return Math.round(2 + ((clampFrequency(frequencyHz) - 100) / 19900) * 6);
}

export function buildPwmPath(dutyPercent: number, cycles: number, width = 300, highY = 24, lowY = 88) {
  const duty = clampDuty(dutyPercent);
  const startX = 10;
  const usableWidth = width - startX * 2;
  const cycleWidth = usableWidth / cycles;
  let path = `M ${startX} ${duty === 0 ? lowY : highY}`;
  for (let cycle = 0; cycle < cycles; cycle += 1) {
    const cycleStart = startX + cycle * cycleWidth;
    const highEnd = cycleStart + cycleWidth * (duty / 100);
    const cycleEnd = cycleStart + cycleWidth;
    if (duty === 0) {
      path += ` L ${cycleEnd} ${lowY}`;
    } else if (duty === 100) {
      path += ` L ${cycleEnd} ${highY}`;
    } else {
      path += ` L ${highEnd} ${highY} L ${highEnd} ${lowY} L ${cycleEnd} ${lowY}`;
      if (cycle < cycles - 1) path += ` L ${cycleEnd} ${highY}`;
    }
  }
  return path;
}
