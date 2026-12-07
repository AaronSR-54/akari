import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { VaultContextValue } from '@web/components/vault-context';
import { VaultContext } from '@web/components/vault-context';
import { VaultGate } from '@web/components/vault-gate';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

function vaultValue(overrides: Partial<VaultContextValue>): VaultContextValue {
  return {
    status: 'loading',
    record: null,
    error: null,
    busy: false,
    unlock: vi.fn().mockResolvedValue(undefined),
    unlockWithRecovery: vi.fn().mockResolvedValue(undefined),
    refresh: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function renderGate(value: VaultContextValue) {
  return render(
    <VaultContext.Provider value={value}>
      <VaultGate>
        <p>Contenido privado</p>
      </VaultGate>
    </VaultContext.Provider>,
  );
}

describe('VaultGate', () => {
  it('muestra el contenido cuando el espacio ya está abierto', () => {
    renderGate(vaultValue({ status: 'unlocked' }));
    expect(screen.getByText('Contenido privado')).toBeTruthy();
  });

  it('deja pasar el modo demo sin vault', () => {
    renderGate(vaultValue({ status: 'disabled' }));
    expect(screen.getByText('Contenido privado')).toBeTruthy();
  });

  it('solo pide la contraseña antigua durante la migración', () => {
    renderGate(vaultValue({ status: 'migrate' }));
    expect(screen.queryByText('Contenido privado')).toBeNull();
    expect(screen.getByText('Última vez: abre tus datos')).toBeTruthy();
  });

  it('muestra el error de apertura sin borrar el contenido', () => {
    renderGate(vaultValue({ status: 'error', error: 'No se ha podido abrir' }));
    expect(screen.queryByText('Contenido privado')).toBeNull();
    expect(screen.getByText('No se ha podido abrir el espacio local')).toBeTruthy();
  });
});
