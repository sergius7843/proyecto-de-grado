import type { AdcResolutionBits } from "../../types/session";

export const ADC_RESOLUTIONS: AdcResolutionBits[] = [9, 10, 11, 12];

export function clampNormalizedInput(value: number) {
  return Math.min(100, Math.max(0, value));
}

export function adcLevelCount(bits: AdcResolutionBits) {
  return 2 ** bits;
}

export function adcMaximum(bits: AdcResolutionBits) {
  return adcLevelCount(bits) - 1;
}

export function adcRawValue(normalizedInput: number, bits: AdcResolutionBits) {
  return Math.round((clampNormalizedInput(normalizedInput) / 100) * adcMaximum(bits));
}
