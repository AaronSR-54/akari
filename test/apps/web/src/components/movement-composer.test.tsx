import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  usePathname: () => '/movimientos',
}));

vi.mock('@web/hooks', () => ({
  useAccounts: () => [],
  useGroups: () => [],
  useOverview: () => ({ balancesByAccount: {} }),
}));

vi.mock('@web/components/movement-dialog', () => ({
  MovementDialog: ({ open, defaultAccountId }: { open: boolean; defaultAccountId?: string }) =>
    open ? (
      <div role="dialog" aria-label="Nuevo movimiento" data-account={defaultAccountId}>
        Formulario individual
      </div>
    ) : null,
}));

vi.mock('@web/components/group-expense-dialog', () => ({
  GroupExpenseDialog: ({ open }: { open: boolean }) =>
    open ? (
      <div role="dialog" aria-label="Nuevo gasto grupal">
        Formulario grupal
      </div>
    ) : null,
}));

import { MovementComposerProvider } from '@web/components/movement-composer';
import { useMovementComposer } from '@web/hooks/screens/use-movement-composer';

function Trigger() {
  const open = useMovementComposer();
  return (
    <button type="button" onClick={() => open({ accountId: 'acc-1' })}>
      Abrir alta
    </button>
  );
}

function setup() {
  return render(
    <MovementComposerProvider>
      <Trigger />
    </MovementComposerProvider>,
  );
}

describe('MovementComposerProvider', () => {
  it('ofrece elegir entre movimiento individual y gasto grupal', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Abrir alta' }));
    const chooser = screen.getByRole('dialog', { name: 'Añadir movimiento' });
    expect(within(chooser).getByRole('button', { name: /Movimiento individual/ })).toBeVisible();
    expect(within(chooser).getByRole('button', { name: /Gasto grupal/ })).toBeVisible();
    expect(screen.queryByRole('dialog', { name: 'Nuevo movimiento' })).toBeNull();
  });

  it('abre el formulario individual conservando la cuenta preseleccionada', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Abrir alta' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Añadir movimiento' })).getByRole('button', {
        name: /Movimiento individual/,
      }),
    );

    const dialog = screen.getByRole('dialog', { name: 'Nuevo movimiento' });
    expect(dialog).toHaveAttribute('data-account', 'acc-1');
    expect(screen.queryByRole('dialog', { name: 'Añadir movimiento' })).toBeNull();
  });

  it('abre el gasto grupal en su propio modal', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Abrir alta' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Añadir movimiento' })).getByRole('button', {
        name: /Gasto grupal/,
      }),
    );

    expect(screen.getByRole('dialog', { name: 'Nuevo gasto grupal' })).toBeVisible();
    expect(screen.queryByRole('dialog', { name: 'Añadir movimiento' })).toBeNull();
  });
});
