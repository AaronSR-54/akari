import { describe, expect, it } from 'vitest';
import {
  ONBOARDING_STEPS,
  ONBOARDING_STEP_META,
  onboardingStepIndex,
  parseIncomeDayDraft,
} from '@web/lib/onboarding';

describe('onboarding', () => {
  it('ordena los pasos y expone su metadatos', () => {
    expect(ONBOARDING_STEPS).toEqual(['name', 'currency', 'income', 'banks', 'cloud']);
    expect(onboardingStepIndex('name')).toBe(0);
    expect(onboardingStepIndex('cloud')).toBe(4);
    expect(ONBOARDING_STEP_META.income.title).toBe('Tu ingreso mensual');
  });

  it('interpreta el borrador del día de ingreso', () => {
    expect(parseIncomeDayDraft('')).toBeNull();
    expect(parseIncomeDayDraft('   ')).toBeNull();
    expect(parseIncomeDayDraft('25')).toBe(25);
  });
});
