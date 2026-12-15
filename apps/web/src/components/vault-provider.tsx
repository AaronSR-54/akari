'use client';

import type { ReactNode } from 'react';
import { VaultContext, useVaultState } from '../hooks/data/vault';

type VaultProviderProps = {
  ready: boolean;
  demoMode: boolean;
  children: ReactNode;
};

export function VaultProvider({ ready, demoMode, children }: VaultProviderProps) {
  const value = useVaultState({ ready, demoMode });

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}
