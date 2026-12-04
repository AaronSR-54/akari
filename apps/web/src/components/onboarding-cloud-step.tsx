'use client';

import { Button, Inline, Stack } from '@akari/ui';
import { CloudAccountCard } from './account-panel';

/** Paso 5: cuenta opcional en la nube. */
export function OnboardingCloudStep({
  defaultName,
  busy,
  onBack,
  onSkip,
  onFinish,
}: {
  defaultName: string;
  busy: boolean;
  onBack: () => void;
  onSkip: () => void;
  onFinish: () => void;
}) {
  return (
    <Stack gap={4}>
      <CloudAccountCard variant="onboarding" bare defaultName={defaultName} />
      <div className="flex flex-col gap-3 border-t border-border-subtle pt-4">
        <p className="text-ui-12 text-text-secondary">
          Si no conectas una cuenta, tus datos se quedan en este dispositivo. Puedes hacerlo más
          tarde desde Ajustes.
        </p>
        <Inline className="flex-wrap justify-between gap-2">
          <Button variant="tertiary" onClick={onBack}>
            Atrás
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button variant="tertiary" onClick={onSkip}>
              Ahora no
            </Button>
            <Button onClick={onFinish} loading={busy}>
              Terminar
            </Button>
          </div>
        </Inline>
      </div>
    </Stack>
  );
}
