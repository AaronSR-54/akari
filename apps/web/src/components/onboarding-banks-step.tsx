'use client';

import { bankCatalog } from '@akari/domain';
import { Badge, Banner, Button, SectionHeader, Stack } from '@akari/ui';
import { BankIcon } from './bank-icon';

/** Paso 4: bancos compatibles e importación. */
export function OnboardingBanksStep({
  busy,
  onBack,
  onSkip,
  onContinue,
}: {
  busy: boolean;
  onBack: () => void;
  onSkip: () => void;
  onContinue: () => void;
}) {
  return (
    <Stack gap={4}>
      <SectionHeader
        title="Bancos compatibles"
        action={<Badge tone="positive">CSV y Excel</Badge>}
      />
      <ul
        aria-label="Bancos compatibles"
        className="grid grid-cols-4 justify-items-center gap-4 sm:grid-cols-5"
      >
        {bankCatalog
          .filter((bank) => bank.icon === 'app')
          .map((bank) => (
            <li key={bank.id} title={bank.name} aria-label={bank.name} role="img">
              <span className="grid h-16 w-16 place-items-center rounded-full border border-border-subtle bg-surface-default p-1 shadow-sm sm:h-[72px] sm:w-[72px]">
                <BankIcon bankId={bank.id} size={64} />
              </span>
            </li>
          ))}
      </ul>
      <Banner tone="info" title="Tus datos bancarios no se usan para nada">
        El archivo se procesa en tu navegador y solo sirve para crear tus movimientos sin
        configurarlo todo a mano. No lo enviamos a tu banco ni lo usamos con otros fines. Supabase
        cifra los datos en tránsito y en reposo; el cifrado de extremo a extremo llegará más
        adelante.
      </Banner>
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="tertiary" size="sm" onClick={onBack}>
          Atrás
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="tertiary" onClick={onSkip}>
            Omitir
          </Button>
          <Button onClick={onContinue} loading={busy}>
            Continuar
          </Button>
        </div>
      </div>
    </Stack>
  );
}
