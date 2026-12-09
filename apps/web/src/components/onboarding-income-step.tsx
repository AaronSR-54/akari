'use client';

import { Button, MonthDayPicker, Stack } from '@akari/ui';
import { parseIncomeDayDraft } from '../lib/onboarding';

/** Paso 3: día del ingreso principal, opcional. */
export function OnboardingIncomeStep({
  incomeDay,
  error,
  busy,
  onChange,
  onBack,
  onSkip,
  onContinue,
}: {
  incomeDay: string;
  error: string | undefined;
  busy: boolean;
  onChange: (value: string) => void;
  onBack: () => void;
  onSkip: () => void;
  onContinue: () => void;
}) {
  return (
    <Stack gap={4}>
      <MonthDayPicker
        value={parseIncomeDayDraft(incomeDay)}
        onSelect={(day) => onChange(String(day))}
        label="Día del ingreso principal"
      />
      <div className="text-center">
        <p className="text-ui-12-strong text-text-primary">
          {incomeDay.trim() === '' ? 'Sin definir' : `Día ${incomeDay} de cada mes`}
        </p>
        <p className="text-ui-10 text-text-secondary">
          Opcional. Si el mes es más corto, se ajusta al último día.
        </p>
        {error ? <p className="mt-1 text-ui-11 text-status-danger-text">{error}</p> : null}
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="tertiary" size="sm" onClick={onBack}>
          Atrás
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="tertiary" onClick={onSkip}>
            No lo tengo
          </Button>
          <Button onClick={onContinue} loading={busy}>
            Continuar
          </Button>
        </div>
      </div>
    </Stack>
  );
}
