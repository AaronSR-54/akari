'use client';

import type { Account } from '@akari/domain';
import { Banner, Button, IconUpload } from '@akari/ui';
import { AccountSelect } from './account-select';

/** Paso inicial: cuenta destino y selector de archivo. */
export function ImportCsvFileStep({
  accounts,
  balances,
  accountId,
  onAccountChange,
  onPickFile,
  busy,
}: {
  accounts: Account[] | undefined;
  balances: Record<string, { minor: number }>;
  accountId: string;
  onAccountChange: (accountId: string) => void;
  onPickFile: () => void;
  busy: boolean;
}) {
  return (
    <>
      {!accounts || accounts.length === 0 ? (
        <Banner tone="warning" title="Necesitas una cuenta">
          Crea una cuenta antes de importar movimientos.
        </Banner>
      ) : (
        <AccountSelect
          ariaLabel="Cuenta destino"
          label="Cuenta destino"
          help="Los movimientos importados se guardarán en esta cuenta."
          value={accountId}
          onChange={onAccountChange}
          accounts={accounts}
          balances={balances}
          emptyLabel="Selecciona una cuenta"
          allowEmpty={false}
          showIcon
          variant="field"
        />
      )}

      <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border-strong bg-surface-sunken px-4 py-8 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-surface-default text-accent-strong">
          <IconUpload size={24} />
        </span>
        <p className="text-ui-13-strong text-text-primary">
          Elige el extracto que has descargado de tu banco
        </p>
        <Button
          variant="secondary"
          onClick={onPickFile}
          loading={busy}
          disabled={!accounts || accounts.length === 0}
        >
          Elegir archivo CSV o Excel
        </Button>
        <p className="max-w-md text-ui-11 text-text-secondary">
          Aceptamos CSV y Excel (.xlsx y .xls) de hasta 5 MB y 5.000 movimientos. El archivo se
          procesa en tu navegador y no se sube a ningún servicio.
        </p>
      </div>
    </>
  );
}
