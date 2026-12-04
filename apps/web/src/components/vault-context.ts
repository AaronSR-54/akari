'use client';

import { createContext, useContext } from 'react';
import type { VaultRecord } from '@akari/data';

export type VaultStatus =
  | 'loading'
  | 'disabled'
  | 'setup'
  | 'locked'
  | 'reset-passcode'
  | 'unlocked'
  | 'error';

export type VaultContextValue = {
  status: VaultStatus;
  record: VaultRecord | null;
  error: string | null;
  busy: boolean;
  plaintextRows: number;
  recoveryKey: string | null;
  autoLockMinutes: number;
  createPasscode: (passcode: string) => Promise<void>;
  confirmRecoveryKey: () => void;
  unlock: (passcode: string) => Promise<void>;
  unlockWithRecovery: (recoveryKey: string) => Promise<void>;
  setPasscodeAfterRecovery: (passcode: string) => Promise<void>;
  changePasscode: (current: string, next: string) => Promise<void>;
  setAutoLockMinutes: (minutes: number) => Promise<void>;
  lock: () => void;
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
