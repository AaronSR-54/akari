'use client';

import { Button, cn } from '@akari/ui';

/** Paso 1: el nombre del perfil. */
export function OnboardingNameStep({
  name,
  error,
  busy,
  disabled,
  onChange,
  onContinue,
}: {
  name: string;
  error: string | undefined;
  busy: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
  onContinue: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-5 py-6">
      <label htmlFor="onboarding-name" className="sr-only">
        Tu nombre
      </label>
      <input
        id="onboarding-name"
        value={name}
        onChange={(event) => onChange(event.target.value)}
        maxLength={40}
        autoComplete="name"
        autoFocus
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby="onboarding-name-help"
        placeholder="Tu nombre"
        className={cn(
          'w-full max-w-xl cursor-text border-0 bg-transparent p-0 text-center text-ui-32-bold caret-accent-default outline-none ring-0 placeholder:text-text-placeholder focus:outline-none focus:ring-0 md:text-heading-xxl',
          error ? 'text-status-danger-text' : 'text-text-primary',
        )}
      />
      <p
        id="onboarding-name-help"
        className={cn(
          'max-w-sm text-center text-ui-11',
          error ? 'text-status-danger-text' : 'text-text-secondary',
        )}
        aria-live="polite"
      >
        {error ?? 'Toca el texto y escribe tu nombre. No hay nada que seleccionar.'}
      </p>
      <div className="flex flex-wrap justify-end gap-2 self-stretch">
        <Button onClick={onContinue} loading={busy} disabled={disabled}>
          Continuar
        </Button>
      </div>
    </div>
  );
}
