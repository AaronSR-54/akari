'use client';

import { Button, cn, Stack } from '@akari/ui';
import { CURRENCY_SYMBOL } from '../lib/onboarding';
import { currencyOptions } from '../lib/options';

/** Paso 2: divisa principal. */
export function OnboardingCurrencyStep({
  currency,
  busy,
  onChange,
  onBack,
  onContinue,
}: {
  currency: string;
  busy: boolean;
  onChange: (value: string) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <Stack gap={4}>
      <div className="grid grid-cols-2 gap-3">
        {currencyOptions.map((option) => {
          const selected = currency === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={selected}
              className={cn(
                'flex flex-col items-start gap-1 rounded-xl border px-4 py-3 text-left transition-colors',
                selected
                  ? 'border-accent-default bg-accent-soft text-text-primary'
                  : 'border-border-subtle bg-surface-default text-text-secondary hover:bg-surface-sunken',
              )}
            >
              <span className="text-ui-24-bold">{CURRENCY_SYMBOL[option.value]}</span>
              <span className="text-ui-12-strong">{option.label}</span>
              <span className="text-ui-10 text-text-tertiary">{option.value}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="tertiary" size="sm" onClick={onBack}>
          Atrás
        </Button>
        <Button onClick={onContinue} loading={busy}>
          Continuar
        </Button>
      </div>
    </Stack>
  );
}
