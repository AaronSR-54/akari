import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { type ReactNode } from 'react';
import { AkariDB } from '@data/db.js';
import { createCodec, type DataCodec } from '@data/crypto/codec.js';
import { createRepositories } from '@data/repositories.js';
import { legacyVaultRecord } from './vault-fixtures.js';
import { DataContext } from '@web/components/providers';
import { VaultProvider } from '@web/components/vault-provider';
import { useVault } from '@web/components/vault-context';

const PASSCODE = 'contraseña-larga';

let db: AkariDB | null = null;

afterEach(async () => {
  if (db) {
    await db.delete();
    db = null;
  }
});

function Harness({ prefix = '' }: { prefix?: string }) {
  const vault = useVault();
  return (
    <div>
      <span data-testid={`${prefix}status`}>{vault.status}</span>
      <span data-testid={`${prefix}error`}>{vault.error ?? ''}</span>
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

function renderVault(wrapper: (props: { children: ReactNode }) => ReactNode, prefix = '') {
  return render(
    <VaultProvider ready demoMode={false}>
      <Harness prefix={prefix} />
    </VaultProvider>,
    { wrapper },
  );
}

describe('VaultProvider', () => {
  it('crea y abre el vault sin pedir ninguna clave', async () => {
    const { database, repositories, wrapper } = setup();
    renderVault(wrapper);

    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));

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

  it('se vuelve a abrir solo al recargar, sin contraseña', async () => {
    const first = setup();
    const view = renderVault(first.wrapper);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));
    view.unmount();

    const second = setupWithDatabase(first.database);
    renderVault(second.wrapper);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));
    expect(screen.getByTestId('error').textContent).toBe('');
  });

  it('pide la contraseña una sola vez para migrar un vault antiguo', async () => {
    const first = setup();
    await first.database.vault.put(await legacyVaultRecord(PASSCODE));
    const user = userEvent.setup();
    const view = renderVault(first.wrapper);

    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('migrate'));
    await user.click(screen.getByTestId('abrir'));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));

    const stored = await first.database.vault.get('vault');
    expect(stored?.version).toBe(2);
    view.unmount();

    const second = setupWithDatabase(first.database);
    renderVault(second.wrapper);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unlocked'));
  });

  it('rechaza la contraseña incorrecta durante la migración y no toca el vault', async () => {
    const { database, wrapper } = setup();
    await database.vault.put(await legacyVaultRecord(PASSCODE));
    const user = userEvent.setup();
    renderVault(wrapper);

    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('migrate'));
    await user.click(screen.getByTestId('fallar'));
    await waitFor(() =>
      expect(screen.getByTestId('error').textContent).toMatch(/No se ha podido desbloquear/),
    );
    expect((await database.vault.get('vault'))?.version).toBe(1);
  });
});
