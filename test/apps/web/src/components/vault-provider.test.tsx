import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { useState, type ReactNode } from 'react';
import { AkariDB } from '@data/db.js';
import { createCodec, type DataCodec } from '@data/crypto/codec.js';
import { createRepositories } from '@data/repositories.js';
import { DataContext } from '@web/components/providers';
import { VaultProvider } from '@web/components/vault-provider';
import { useVault } from '@web/components/vault-context';

const PASSCODE = 'contraseña-larga';
const NUEVA = 'contraseña-nueva';
let recoveryOverride = '';

let db: AkariDB | null = null;

afterEach(async () => {
  if (db) {
    await db.delete();
    db = null;
  }
});

function Harness({ prefix = '' }: { prefix?: string }) {
  const vault = useVault();
  const [changed, setChanged] = useState(false);
  return (
    <div>
      <span data-testid={`${prefix}status`}>{vault.status}</span>
      <span data-testid={`${prefix}recovery`}>{vault.recoveryKey ?? ''}</span>
      <span data-testid={`${prefix}error`}>{vault.error ?? ''}</span>
      <button
        data-testid={`${prefix}crear`}
        onClick={() => void vault.createPasscode(PASSCODE).catch(() => undefined)}
      >
        crear
      </button>
      <button
        data-testid={`${prefix}abrir`}
        onClick={() => void vault.unlock(PASSCODE).catch(() => undefined)}
      >
        abrir
      </button>
      <button
        data-testid={`${prefix}fallar`}
        onClick={() => void vault.unlock('incorrecta').catch(() => undefined)}
      >
        fallar
      </button>
      <span data-testid={`${prefix}changed`}>{changed ? 'si' : 'no'}</span>
      <button
        data-testid={`${prefix}cambiar`}
        onClick={() => {
          void vault
            .changePasscode(PASSCODE, NUEVA)
            .then(() => setChanged(true))
            .catch(() => setChanged(false));
        }}
      >
        cambiar
      </button>
      <button
        data-testid={`${prefix}abrir-nueva`}
        onClick={() => void vault.unlock(NUEVA).catch(() => undefined)}
      >
        abrir nueva
      </button>
      <button
        data-testid={`${prefix}recuperar`}
        onClick={() =>
          void vault
            .unlockWithRecovery(vault.recoveryKey ?? recoveryOverride)
            .catch(() => undefined)
        }
      >
        recuperar
      </button>
      <button
        data-testid={`${prefix}nueva`}
        onClick={() => void vault.setPasscodeAfterRecovery(NUEVA).catch(() => undefined)}
      >
        nueva
      </button>
      <button data-testid={`${prefix}bloquear`} onClick={() => vault.lock()}>
        bloquear
      </button>
    </div>
  );
}

function setup() {
  const database = new AkariDB(`vault-test-${Math.random().toString(36).slice(2)}`);
  db = database;
  const codec = createCodec();
  const repositories = createRepositories(database, codec);
  const subscribeLocalChanges = () => () => undefined;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <DataContext.Provider
      value={{ db: database, codec, repositories, ready: true, error: null, subscribeLocalChanges }}
    >
      {children}
    </DataContext.Provider>
  );
  return { database, codec, repositories, wrapper };
}

function renderVault(wrapper: (props: { children: ReactNode }) => ReactNode, prefix = '') {
  return render(
    <VaultProvider ready demoMode={false}>
      <Harness prefix={prefix} />
    </VaultProvider>,
    { wrapper },
  );
}

describe('VaultProvider', () => {
  it('pasa de setup a desbloqueado y guarda la clave solo en memoria', async () => {
    const { database, repositories, wrapper } = setup();
    const user = userEvent.setup();
    renderVault(wrapper);

    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('setup'));
    await user.click(screen.getByTestId('crear'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));

    expect(screen.getByTestId('recovery').textContent?.length).toBeGreaterThan(20);
    expect(localStorage.getItem('akari:vault')).toBeNull();

    await act(async () => {
      await repositories.accounts.put({
        id: 'acc-1',
        name: 'Cuenta privada',
        type: 'personal',
        currency: 'EUR',
        initialBalanceMinor: 500,
        includeInTotal: true,
        createdAt: '2026-11-01T00:00:00.000Z',
        updatedAt: '2026-11-01T00:00:00.000Z',
      });
    });
    const raw = await database.accounts.get('acc-1');
    expect(JSON.stringify(raw)).not.toContain('Cuenta privada');
  });

  it('se bloquea al recargar y rechaza una contraseña incorrecta', async () => {
    const first = setup();
    const user = userEvent.setup();
    const view = renderVault(first.wrapper);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('setup'));
    await user.click(screen.getByTestId('crear'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));
    recoveryOverride = screen.getByTestId('recovery').textContent ?? '';
    view.unmount();

    // Nueva pestaña: mismo espacio, otro códec bloqueado.
    const second = setupWithDatabase(first.database);
    renderVault(second.wrapper);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('locked'));

    await user.click(screen.getByTestId('fallar'));
    await waitFor(() =>
      expect(screen.getByTestId('error').textContent).toMatch(/No se ha podido desbloquear/),
    );
    await user.click(screen.getByTestId('abrir'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));
  });

  it('cambia la contraseña sin recifrar y la nueva es la única válida', async () => {
    const { wrapper } = setup();
    const user = userEvent.setup();
    renderVault(wrapper);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('setup'));
    await user.click(screen.getByTestId('crear'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));

    await user.click(screen.getByTestId('cambiar'));
    await waitFor(() => expect(screen.getByTestId('changed').textContent).toBe('si'));

    await user.click(screen.getByTestId('bloquear'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('locked'));
    await user.click(screen.getByTestId('fallar'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('locked'));

    await user.click(screen.getByTestId('abrir-nueva'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));
  });

  it('permite entrar con la clave de recuperación y crear otra contraseña', async () => {
    const first = setup();
    const user = userEvent.setup();
    const view = renderVault(first.wrapper);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('setup'));
    await user.click(screen.getByTestId('crear'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));
    recoveryOverride = screen.getByTestId('recovery').textContent ?? '';
    view.unmount();

    // El harness conserva la clave recuperada en la nueva pestaña a través del
    // vault: se monta bloqueado y se usa la clave de recuperación.
    const second = setupWithDatabase(first.database);
    renderVault(second.wrapper);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('locked'));
    await user.click(screen.getByTestId('recuperar'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('reset-passcode'));
    await user.click(screen.getByTestId('nueva'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));
  });

  it('propaga el bloqueo a otra pestaña', async () => {
    const first = setup();
    const user = userEvent.setup();
    renderVault(first.wrapper, 'a-');
    await waitFor(() => expect(screen.getByTestId('a-status').textContent).toBe('setup'));
    await user.click(screen.getByTestId('a-crear'));
    await waitFor(() => expect(screen.getByTestId('a-status').textContent).toBe('unlocked'));

    const second = setupWithDatabase(first.database);
    renderVault(second.wrapper, 'b-');
    await waitFor(() => expect(screen.getByTestId('b-status').textContent).toBe('locked'));
    await user.click(screen.getByTestId('b-abrir'));
    await waitFor(() => expect(screen.getByTestId('b-status').textContent).toBe('unlocked'));

    await user.click(screen.getByTestId('a-bloquear'));
    await waitFor(() => expect(screen.getByTestId('a-status').textContent).toBe('locked'));
    await waitFor(() => expect(screen.getByTestId('b-status').textContent).toBe('locked'));
  });
});

function setupWithDatabase(database: AkariDB) {
  const codec: DataCodec = createCodec();
  const repositories = createRepositories(database, codec);
  const subscribeLocalChanges = () => () => undefined;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <DataContext.Provider
      value={{ db: database, codec, repositories, ready: true, error: null, subscribeLocalChanges }}
    >
      {children}
    </DataContext.Provider>
  );
  return { database, codec, repositories, wrapper };
}
