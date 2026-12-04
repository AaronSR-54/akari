'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Button, StatePage } from '@akari/ui';
import { PageLoader } from './page-loader';
import { useVaultOptional } from './vault-context';
import {
  VaultNewPasscodeScreen,
  VaultRecoveryKeyScreen,
  VaultSetupScreen,
  VaultUnlockScreen,
} from './vault-screens';

/** Rutas que no muestran datos financieros y no fuerzan crear la contraseña. */
const UNSETUP_PATHS = ['/entrar'];

export function VaultGate({ children }: { children: ReactNode }) {
  const vault = useVaultOptional();
  const pathname = usePathname();

  if (!vault) return <>{children}</>;
  if (vault.status === 'disabled') return <>{children}</>;
  if (vault.status === 'unlocked') {
    if (vault.recoveryKey) {
      return (
        <VaultRecoveryKeyScreen
          recoveryKey={vault.recoveryKey}
          onConfirm={vault.confirmRecoveryKey}
        />
      );
    }
    return <>{children}</>;
  }
  if (vault.status === 'loading') return <PageLoader />;
  if (vault.status === 'setup') {
    if (UNSETUP_PATHS.includes(pathname ?? '')) return <>{children}</>;
    return (
      <VaultSetupScreen
        plaintextRows={vault.plaintextRows}
        busy={vault.busy}
        error={vault.error}
        onSubmit={vault.createPasscode}
      />
    );
  }
  if (vault.status === 'locked') {
    return (
      <VaultUnlockScreen
        busy={vault.busy}
        error={vault.error}
        onUnlock={vault.unlock}
        onRecovery={vault.unlockWithRecovery}
      />
    );
  }
  if (vault.status === 'reset-passcode') {
    return (
      <VaultNewPasscodeScreen
        busy={vault.busy}
        error={vault.error}
        onSubmit={vault.setPasscodeAfterRecovery}
      />
    );
  }

  return (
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
