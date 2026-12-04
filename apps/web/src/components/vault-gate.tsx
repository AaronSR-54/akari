'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Button, StatePage } from '@akari/ui';
import { PageLoader } from './page-loader';
import { useVaultOptional } from './vault-context';
import { useCloudOptional } from './cloud-provider';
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
  const cloud = useCloudOptional();
  const pathname = usePathname();
  // Sin sesión, la compuerta de acceso debe poder redirigir a /entrar; no se
  // tapa con la creación de contraseña. Onboarding y /entrar son la excepción.
  const noSession = Boolean(
    cloud?.sessionReady && !cloud.hasUser && !cloud.demoMode && pathname !== '/onboarding',
  );

  const status = vault?.status ?? 'unlocked';
  let content: ReactNode = children;

  if (vault) {
    if (vault.status === 'unlocked') {
      content = vault.recoveryKey ? (
        <VaultRecoveryKeyScreen
          recoveryKey={vault.recoveryKey}
          onConfirm={vault.confirmRecoveryKey}
        />
      ) : (
        children
      );
    } else if (vault.status === 'loading') {
      content = <PageLoader />;
    } else if (vault.status === 'setup') {
      content = noSession || UNSETUP_PATHS.includes(pathname ?? '') ? (
        children
      ) : (
        <VaultSetupScreen
          plaintextRows={vault.plaintextRows}
          busy={vault.busy}
          error={vault.error}
          onSubmit={vault.createPasscode}
        />
      );
    } else if (vault.status === 'locked') {
      content = (
        <VaultUnlockScreen
          busy={vault.busy}
          error={vault.error}
          onUnlock={vault.unlock}
          onRecovery={vault.unlockWithRecovery}
        />
      );
    } else if (vault.status === 'reset-passcode') {
      content = (
        <VaultNewPasscodeScreen
          busy={vault.busy}
          error={vault.error}
          onSubmit={vault.setPasscodeAfterRecovery}
        />
      );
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
