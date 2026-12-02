import { describe, expect, it } from 'vitest';
import {
  calculateBmi,
  cmToFeetInches,
  feetInchesToCm,
  kgToLb,
  lbToKg,
} from './bmi.service.ts';

describe('bmi.service', () => {
  it('computes BMI, WHO category, scale position, and healthy weight range accurately', () => {
    const normal = calculateBmi(70, 175);
    expect(normal).not.toBeNull();
    expect(normal!.bmi).toBe(22.9);
    expect(normal!.category).toBe('normal');
    expect(normal!.label).toBe('Normal');
    expect(normal!.tone).toBe('success');
    expect(normal!.healthyWeightMinKg).toBe(56.7);
    expect(normal!.healthyWeightMaxKg).toBe(76.3);

    expect(calculateBmi(50, 175)?.category).toBe('underweight');
    expect(calculateBmi(85, 175)?.category).toBe('overweight');
    expect(calculateBmi(100, 175)?.category).toBe('obese');
    expect(calculateBmi(0, 175)).toBeNull();
    expect(calculateBmi(70, 0)).toBeNull();
  });

  it('converts between metric and imperial height and weight cleanly', () => {
    expect(kgToLb(70)).toBe(154.3);
    expect(lbToKg(154.3)).toBe(70);
    expect(cmToFeetInches(175)).toEqual({ feet: 5, inches: 8.9 });
    expect(feetInchesToCm(5, 9)).toBe(175.3);
  });
});
