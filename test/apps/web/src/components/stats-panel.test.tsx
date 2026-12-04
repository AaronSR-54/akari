import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@web/components/category-breakdown', () => ({
  CategoryBreakdown: ({ period }: { period: string }) => (
    <div data-testid="categories" data-period={period} />
  ),
}));
vi.mock('@web/components/category-budgets-panel', () => ({
  CategoryBudgetsPanel: ({ period }: { period: string }) => (
    <div data-testid="budgets" data-period={period} />
  ),
}));
vi.mock('@web/components/top-expenses-view', () => ({
  TopExpensesView: ({ period }: { period: string }) => (
    <div data-testid="top-expenses" data-period={period} />
  ),
}));

import { StatsPanel } from '@web/components/stats-panel';

describe('panel de estadísticas', () => {
  it('arranca en mes y presenta las tres vistas en un carrusel horizontal', () => {
    render(<StatsPanel currency="EUR" />);
    expect(screen.getByRole('heading', { name: 'Gasto por categoría' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Estadísticas del periodo' })).toBeInTheDocument();
    expect(screen.getByTestId('categories')).toHaveAttribute('data-period', 'month');
    expect(screen.getByTestId('budgets')).toHaveAttribute('data-period', 'month');
    expect(screen.getByTestId('top-expenses')).toHaveAttribute('data-period', 'month');
  });

  it('deja aire entre el filtro y las tres vistas', () => {
    const { container } = render(<StatsPanel currency="EUR" />);
    const carousel = container.querySelector('[data-stats-carousel]');
    expect(carousel?.className).toContain('mt-4');
  });

  it('muestra los puntos de paginación de las tres vistas', () => {    render(<StatsPanel currency="EUR" />);
    expect(screen.getByRole('group', { name: 'Vistas de estadísticas' })).toBeInTheDocument();
    const dots = screen.getAllByRole('button', { name: /^Ir a/ });
    expect(dots).toHaveLength(3);
    expect(dots[0]).toHaveAttribute('aria-current', 'true');
    fireEvent.click(dots[1]!);
    expect(dots[1]).toHaveAttribute('aria-current', 'true');
    expect(dots[0]).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('heading', { name: 'Límites de gasto' })).toBeInTheDocument();
    fireEvent.click(dots[2]!);
    expect(screen.getByRole('heading', { name: 'Mayores gastos' })).toBeInTheDocument();
  });

  it('aplica el filtro semana/mes/año a las tres vistas', () => {
    render(<StatsPanel currency="EUR" />);
    fireEvent.click(screen.getByRole('button', { name: 'Semana' }));
    expect(screen.getByTestId('categories')).toHaveAttribute('data-period', 'week');
    expect(screen.getByTestId('budgets')).toHaveAttribute('data-period', 'week');
    expect(screen.getByTestId('top-expenses')).toHaveAttribute('data-period', 'week');

    fireEvent.click(screen.getByRole('button', { name: 'Año' }));
    expect(screen.getByTestId('categories')).toHaveAttribute('data-period', 'year');
    expect(screen.getByTestId('budgets')).toHaveAttribute('data-period', 'year');
    expect(screen.getByTestId('top-expenses')).toHaveAttribute('data-period', 'year');
  });
});
