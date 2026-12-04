'use client';

import { cn } from '@akari/ui';
import {
  ONBOARDING_STEPS,
  ONBOARDING_STEP_META,
  onboardingStepIndex,
  type OnboardingStep,
} from '../lib/onboarding';

/** Progreso del asistente: lista en escritorio y puntos en móvil. */
export function OnboardingStepper({ step }: { step: OnboardingStep }) {
  const current = onboardingStepIndex(step);

  return (
    <nav aria-label="Progreso del onboarding" className="w-full">
      <ol className="hidden items-center sm:flex">
        {ONBOARDING_STEPS.map((item, index) => {
          const complete = index < current;
          const active = index === current;
          return (
            <li key={item} className="flex min-w-0 flex-1 items-center gap-2">
              <span
                className={cn(
                  'grid h-8 w-8 shrink-0 place-items-center rounded-full border text-ui-11-strong transition-colors',
                  complete && 'border-accent-default bg-accent-default text-accent-ink',
                  active && 'border-accent-default bg-accent-soft text-accent-strong',
                  !complete &&
                    !active &&
                    'border-border-subtle bg-surface-default text-text-tertiary',
                )}
                aria-current={active ? 'step' : undefined}
              >
                {complete ? '✓' : index + 1}
              </span>
              <span
                className={cn(
                  'truncate text-ui-11-strong',
                  active || complete ? 'text-text-primary' : 'text-text-tertiary',
                )}
              >
                {ONBOARDING_STEP_META[item].title}
              </span>
              {index < ONBOARDING_STEPS.length - 1 ? (
                <span
                  className={cn(
                    'mx-2 h-px min-w-3 flex-1',
                    index < current ? 'bg-accent-default' : 'bg-border-subtle',
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="flex items-center justify-between gap-3 sm:hidden">
        <div>
          <p className="text-ui-10 uppercase tracking-overline text-text-tertiary">
            Paso {current + 1} de {ONBOARDING_STEPS.length}
          </p>
          <p className="text-ui-12-strong text-text-primary">{ONBOARDING_STEP_META[step].title}</p>
        </div>
        <div className="flex items-center gap-1.5">
          {ONBOARDING_STEPS.map((item, index) => (
            <span
              key={item}
              className={cn(
                'h-2 rounded-full transition-all',
                index === current
                  ? 'w-5 bg-accent-default'
                  : index < current
                    ? 'w-2 bg-accent-default'
                    : 'w-2 bg-surface-sunken',
              )}
              aria-current={index === current ? 'step' : undefined}
            />
          ))}
        </div>
      </div>
    </nav>
  );
}
