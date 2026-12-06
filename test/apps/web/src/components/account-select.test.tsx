import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Account } from '@akari/domain';

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { AccountSelect } from '@web/components/account-select';

const accounts: Account[] = [
  {
    id: 'acc-day',
    name: 'Cuenta diaria',
    type: 'personal',
    currency: 'EUR',
    initialBalanceMinor: 120000,
    includeInTotal: true,
    bankId: 'bbva',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'acc-joint',
    name: 'Cuenta conjunta',
    type: 'joint',
    currency: 'EUR',
    initialBalanceMinor: 340000,
    includeInTotal: true,
    bankId: 'santander',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

function stubViewport(mobile: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      matches: mobile ? query.includes('max-width') : query.includes('min-width'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    })),
  });
}

afterEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: undefined,
  });
});

describe('AccountSelect', () => {
  it('abre el panel de escritorio, muestra las tarjetas y elige una cuenta', async () => {
    stubViewport(false);
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <AccountSelect
        ariaLabel="Cuenta"
        value=""
        onChange={onChange}
        accounts={accounts}
        balances={{ 'acc-day': { minor: 120000 }, 'acc-joint': { minor: 340000 } }}
        emptyLabel="Todas las cuentas"
      />,
    );

    await user.click(screen.getByRole('combobox', { name: 'Cuenta' }));
    const listbox = screen.getByRole('listbox', { name: 'Cuenta' });
    expect(within(listbox).getByRole('option', { name: /Todas las cuentas/ })).toBeVisible();
    expect(within(listbox).getAllByRole('option')).toHaveLength(3);
    expect(within(listbox).getByText(/1\.200,00/)).toBeVisible();

    await user.click(within(listbox).getByRole('option', { name: /Cuenta conjunta/ }));
    expect(onChange).toHaveBeenCalledWith('acc-joint');
    expect(screen.queryByRole('listbox', { name: 'Cuenta' })).not.toBeInTheDocument();
  });

  it('oculta el saldo cuando el contexto no lo tiene', async () => {
    stubViewport(false);
    const user = userEvent.setup();
    render(
      <AccountSelect
        ariaLabel="Cuenta"
        value=""
        onChange={() => {}}
        accounts={accounts}
        emptyLabel="Selecciona una cuenta"
        allowEmpty={false}
      />,
    );

    await user.click(screen.getByRole('combobox', { name: 'Cuenta' }));
    const listbox = screen.getByRole('listbox', { name: 'Cuenta' });
    expect(within(listbox).getAllByText('EUR')).toHaveLength(2);
    expect(within(listbox).queryByText('Saldo disponible')).not.toBeInTheDocument();
  });

  it('usa la hoja inferior en móvil', async () => {
    stubViewport(true);
    const user = userEvent.setup();
    render(
      <AccountSelect
        ariaLabel="Cuenta"
        value=""
        onChange={() => {}}
        accounts={accounts}
        emptyLabel="Todas las cuentas"
      />,
    );

    await user.click(screen.getByRole('combobox', { name: 'Cuenta' }));
    expect(screen.getByRole('dialog', { name: 'Cuenta' })).toBeVisible();
    expect(screen.getByRole('listbox', { name: 'Cuenta' })).toBeVisible();
  });

  it('sustituye un encabezado y permite crear una cuenta', async () => {
    stubViewport(false);
    const onCreateAccount = vi.fn();
    const user = userEvent.setup();
    render(
      <AccountSelect
        ariaLabel="Cuentas"
        variant="heading"
        value="acc-day"
        onChange={() => {}}
        accounts={accounts}
        emptyLabel="Sin cuenta"
        allowEmpty={false}
        heading={{ title: 'Cuenta diaria' }}
        onCreateAccount={onCreateAccount}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Cuenta diaria' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Cuenta diaria' }));
    const listbox = screen.getByRole('listbox', { name: 'Cuentas' });
    await user.click(within(listbox).getByRole('button', { name: 'Nueva cuenta' }));
    expect(onCreateAccount).toHaveBeenCalledTimes(1);
  });

  it('muestra la hoja «Cambiar de cuenta» en móvil con la variante de encabezado', async () => {
    stubViewport(true);
    const user = userEvent.setup();
    render(
      <AccountSelect
        ariaLabel="Cuentas"
        variant="heading"
        value="acc-day"
        onChange={() => {}}
        accounts={accounts}
        emptyLabel="Sin cuenta"
        allowEmpty={false}
        heading={{ title: 'Cuenta diaria' }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Cuenta diaria' }));
    expect(screen.getByRole('dialog', { name: 'Cambiar de cuenta' })).toBeVisible();
  });

  it('muestra la variante subtítulo sin pastilla, con banco y nombre', () => {
    stubViewport(false);
    render(
      <AccountSelect
        ariaLabel="Cuenta"
        variant="subtitle"
        value="acc-day"
        onChange={() => {}}
        accounts={accounts}
        emptyLabel="Todas las cuentas"
        showIcon
      />,
    );

    const trigger = screen.getByRole('combobox', { name: 'Cuenta' });
    expect(trigger).toHaveTextContent('Cuenta diaria');
    expect(trigger.className).toContain('text-ui-13-semibold-tall');
    expect(trigger).not.toHaveClass('rounded-full');
    expect(trigger).not.toHaveClass('border');
  });
});
