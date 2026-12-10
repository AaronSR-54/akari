'use client';

import type { ReactNode } from 'react';
import { Button, StatePage } from '@akari/ui';
import { LoadingScreen } from './loading-screen';
import { useVaultOptional } from './vault-context';

export function VaultGate({ children }: { children: ReactNode }) {
  const vault = useVaultOptional();
  const status = vault?.status ?? 'unlocked';
  let content: ReactNode = children;

  if (vault) {
    if (vault.status === 'loading') {
      content = <LoadingScreen fullscreen holdExpanded />;
    } else if (vault.status === 'error') {
      content = (
        <main className="flex min-h-dvh items-center justify-center bg-surface-sunken p-4">
          <StatePage
            type="empty"
            title="No se ha podido abrir el espacio local"
            description={vault.error ?? 'Vuelve a intentarlo.'}
            primaryAction={<Button onClick={() => void vault.refresh()}>Reintentar</Button>}
          />
        </main>
      );
    }
  }

  return (
    <div className="contents" data-vault-state={status}>
      {content}
    </div>
  );
}
