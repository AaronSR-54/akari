'use client';

import { createContext, useContext } from 'react';
import type { VaultRecord } from '@akari/data';

export type VaultStatus = 'loading' | 'disabled' | 'migrate' | 'unlocked' | 'error';

export type VaultContextValue = {
  status: VaultStatus;
  record: VaultRecord | null;
  error: string | null;
  busy: boolean;
  /** Migración única de un vault antiguo con contraseña. */
  unlock: (passcode: string) => Promise<void>;
  unlockWithRecovery: (recoveryKey: string) => Promise<void>;
  refresh: () => Promise<void>;
};

const VaultContext = createContext<VaultContextValue | null>(null);

export function useVaultOptional(): VaultContextValue | null {
  return useContext(VaultContext);
}

export function useVault(): VaultContextValue {
  const context = useVaultOptional();
  if (!context) throw new Error('useVault debe usarse dentro de VaultProvider');
  return context;
}

export { VaultContext };
