'use client';

import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const navigation = vi.hoisted(() => ({ search: '' }));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(navigation.search),
  usePathname: () => '/movimientos',
}));
vi.mock('../../components/hooks', () => {
  const account = {
    id: 'acc-1',
    name: 'Cuenta diaria',
    type: 'personal',
    currency: 'EUR',
    initialBalanceMinor: 1000,
    includeInTotal: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const movement = {
    id: 'mov-1',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1234,
    currency: 'EUR',
    date: '2026-11-20',
    concept: 'Compra',
    category: 'Otros',
    createdAt: '2026-11-20T10:00:00.000Z',
  };
  return {
    useAccounts: () => [account],
    useMovements: () => [movement],
    useSettings: () => ({ primaryCurrency: 'EUR', shellMode: 'sidebar' }),
    useCategories: () => [],
    useCategoryColors: () => ({}),
  };
});
vi.mock('../../components/movement-composer', () => ({
  useMovementComposer: () => () => {},
}));
vi.mock('../../components/movement-detail-dialog', () => ({
  MovementDetailDialog: ({
    movementId,
    open,
  }: {
    movementId: string | null;
    open: boolean;
  }) => (
    <div
      data-testid="movement-detail"
      data-movement-id={movementId ?? ''}
      data-open={String(open)}
    />
  ),
}));
vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useMediaQuery: () => false };
});

import { MovementsScreen } from './movements';

beforeEach(() => {
  navigation.search = '';
});

describe('MovementsScreen y deep links', () => {
  it('abre el detalle del movimiento indicado en la URL', () => {
    navigation.search = 'movimiento=mov-1';
    render(<MovementsScreen />);

    expect(screen.getByTestId('movement-detail')).toHaveAttribute('data-open', 'true');
    expect(screen.getByTestId('movement-detail')).toHaveAttribute(
      'data-movement-id',
      'mov-1',
    );
  });

  it('mantiene la lista normal si el movimiento no existe', () => {
    navigation.search = 'movimiento=no-existe';
    render(<MovementsScreen />);

    expect(screen.getByTestId('movement-detail')).toHaveAttribute('data-open', 'false');
    expect(screen.getByTestId('movement-detail')).toHaveAttribute('data-movement-id', '');
  });

  it('combina el filtro de cuenta con el detalle del movimiento', () => {
    navigation.search = 'cuenta=acc-1&movimiento=mov-1';
    render(<MovementsScreen />);

    expect(screen.getByTestId('movement-detail')).toHaveAttribute('data-open', 'true');
    expect(screen.getByTestId('movement-detail')).toHaveAttribute(
      'data-movement-id',
      'mov-1',
    );
    expect(screen.getAllByText('Cuenta diaria').length).toBeGreaterThan(0);
  });
});
