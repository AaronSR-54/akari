import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VaultContextValue } from '@web/components/vault-context';
import { VaultContext } from '@web/components/vault-context';
import { VaultGate } from '@web/components/vault-gate';

const pathname = vi.hoisted(() => ({ current: '/' }));

vi.mock('next/navigation', () => ({
  usePathname: () => pathname.current,
}));

const cloud = vi.hoisted(() => ({ sessionReady: true, hasUser: true, demoMode: false }));
vi.mock('@web/components/cloud-provider', () => ({
  useCloudOptional: () => cloud,
}));

function vaultValue(overrides: Partial<VaultContextValue>): VaultContextValue {
  return {
    status: 'loading',
    record: null,
    error: null,
    busy: false,
    plaintextRows: 0,
    recoveryKey: null,
    autoLockMinutes: 15,
    createPasscode: vi.fn().mockResolvedValue(undefined),
    confirmRecoveryKey: vi.fn(),
    unlock: vi.fn().mockResolvedValue(undefined),
    unlockWithRecovery: vi.fn().mockResolvedValue(undefined),
    setPasscodeAfterRecovery: vi.fn().mockResolvedValue(undefined),
    changePasscode: vi.fn().mockResolvedValue(undefined),
    setAutoLockMinutes: vi.fn().mockResolvedValue(undefined),
    lock: vi.fn(),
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

beforeEach(() => {
  pathname.current = '/';
});

describe('VaultGate', () => {
  it('oculta el contenido mientras el espacio está bloqueado', () => {
    renderGate(vaultValue({ status: 'locked' }));
    expect(screen.queryByText('Contenido privado')).toBeNull();
    expect(screen.getByText('Desbloquea tus datos')).toBeTruthy();
  });

  it('muestra el contenido cuando la bóveda está desbloqueada', () => {
    renderGate(vaultValue({ status: 'unlocked' }));
    expect(screen.getByText('Contenido privado')).toBeTruthy();
  });

  it('no exige crear contraseña en /entrar pero sí en el resto', () => {
    pathname.current = '/entrar';
    renderGate(vaultValue({ status: 'setup' }));
    expect(screen.getByText('Contenido privado')).toBeTruthy();

    pathname.current = '/';
    renderGate(vaultValue({ status: 'setup' }));
    expect(screen.getAllByText('Protege tus datos').length).toBeGreaterThan(0);
  });

  it('deja que la compuerta de sesión redirija a /entrar sin bóveda', () => {
    cloud.hasUser = false;
    renderGate(vaultValue({ status: 'setup' }));
    expect(screen.getByText('Contenido privado')).toBeTruthy();
    cloud.hasUser = true;
  });

  it('deja pasar el modo demo sin bóveda', () => {
    renderGate(vaultValue({ status: 'disabled' }));
    expect(screen.getByText('Contenido privado')).toBeTruthy();
  });

  it('muestra la clave de recuperación antes que el contenido', () => {
    renderGate(
      vaultValue({ status: 'unlocked', recoveryKey: 'ABCDEFGH0123456789ABCDEFGH012345' }),
    );
    expect(screen.queryByText('Contenido privado')).toBeNull();
    expect(screen.getByText('Tu clave de recuperación')).toBeTruthy();
  });
});
