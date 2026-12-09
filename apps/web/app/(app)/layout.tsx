import type { ReactNode } from 'react';
import { AppShell } from '../../src/components/shell/app-shell';
import { VaultGate } from '../../src/components/vault-gate';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <VaultGate>
      <AppShell>{children}</AppShell>
    </VaultGate>
  );
}
