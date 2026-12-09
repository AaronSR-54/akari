import type { IconName } from '@akari/ui';

export const ONBOARDING_STEPS = ['name', 'currency', 'income', 'banks', 'cloud'] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const ONBOARDING_STEP_META: Record<
  OnboardingStep,
  { title: string; description: string; icon: IconName }
> = {
  name: {
    title: '¿Cómo te llamas?',
    description:
      'Así te saludamos en el resumen y personalizamos tu perfil. Puedes cambiarlo cuando quieras en Ajustes.',
    icon: 'users',
  },
  currency: {
    title: 'Tu divisa favorita',
    description:
      'La usaremos por defecto al crear cuentas y al mostrar importes. Las cuentas existentes conservan su divisa.',
    icon: 'wallet',
  },
  income: {
    title: 'Tu ingreso mensual',
    description:
      'Si sueles cobrar un día concreto del mes, dínoslo para afinar avisos y previsiones. Es opcional.',
    icon: 'clock',
  },
  banks: {
    title: 'Tu banco',
    description:
      'Descarga el extracto CSV o Excel de tu banco y tráelo a Movimientos o al resumen con «Importar». Puedes mapear las columnas y guardar el formato de tu banco.',
    icon: 'arrows',
  },
  cloud: {
    title: 'Guarda tus datos',
    description:
      'La nube es opcional: sirve para recuperar tus datos en otro dispositivo y no depender de este navegador.',
    icon: 'insights',
  },
};

export const CURRENCY_SYMBOL: Record<string, string> = {
  EUR: '€',
  USD: '$',
  GBP: '£',
  JPY: '¥',
};

export function onboardingStepIndex(step: OnboardingStep): number {
  return ONBOARDING_STEPS.indexOf(step);
}

/** Convierte el borrador del día de ingreso en el valor del perfil. */
export function parseIncomeDayDraft(value: string): number | null {
  return value.trim() === '' ? null : Number(value);
}
