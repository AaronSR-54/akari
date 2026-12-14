import { render, screen, fireEvent, within } from '@testing-library/react';
import type { Account, Movement } from '@akari/domain';
import { describe, expect, it, vi } from 'vitest';
import {
  AccountCard,
  Amount,
  Badge,
  BalanceCard,
  BalanceSummary,
  ChartArea,
  ChartBars,
  DateTile,
  MovementList,
  MovementRow,
  ProgressInline,
  ProgressInstallments,
} from '@ui/data-display.js';

describe('data display', () => {
  it('formatea importes con signo y cifras tabulares', () => {
    render(
      <>
        <Amount minor={1250} currency="EUR" type="expense" />
        <Amount minor={2000} currency="EUR" type="income" />
        <Amount minor={-500} currency="EUR" />
      </>,
    );
    const amounts = [...document.querySelectorAll('[data-amount]')];
    expect(amounts[0]).toHaveTextContent('−');
    expect(amounts[1]).toHaveTextContent('+');
    expect(amounts[2]).toHaveTextContent('−');
    expect(amounts[0]).toHaveClass('font-tabular');
  });

  it('badge comunica el estado con texto, no solo color', () => {
    render(<Badge tone="negative">Vencido</Badge>);
    expect(screen.getByText('Vencido')).toBeInTheDocument();
    expect(screen.getByText('Vencido').className).toContain('bg-status-danger-soft');
  });

  it('la tarjeta de cuenta muestra saldo y estimado', () => {
    render(
      <AccountCard
        name="Cuenta diaria"
        type="personal"
        currency="EUR"
        balanceMinor={245001}
        meta="Actualizada hace 2 min"
      />,
    );
    expect(screen.getByText('Cuenta diaria')).toBeInTheDocument();
    expect(screen.getByText('Personal')).toBeInTheDocument();
    expect(screen.getByText('Saldo disponible')).toBeInTheDocument();
    expect(screen.getByText('Actualizada hace 2 min')).toBeInTheDocument();
  });

  it('movement row distingue gasto e ingreso y permite acción', () => {
    render(
      <MovementRow
        concept="Cena"
        category="Ocio"
        dateLabel="10 nov"
        amountMinor={4500}
        currency="EUR"
        type="expense"
      />,
    );
    expect(screen.getByText('Cena')).toBeInTheDocument();
    expect(screen.getByText(/10 nov/)).toBeInTheDocument();
    expect(screen.getByText('Ocio')).toBeInTheDocument();
  });

  it('movement row acepta un icono propio sin perder el genérico por defecto', () => {
    const { container, rerender } = render(
      <MovementRow
        concept="Cena"
        category="Ocio"
        dateLabel="10 nov"
        amountMinor={4500}
        currency="EUR"
        type="expense"
      />,
    );
    expect(container.querySelector('svg')).toBeInTheDocument();

    rerender(
      <MovementRow
        concept="Cena"
        category="Ocio"
        dateLabel="10 nov"
        amountMinor={4500}
        currency="EUR"
        type="expense"
        icon={<span data-testid="icono-banco" />}
      />,
    );
    expect(screen.getByTestId('icono-banco')).toBeInTheDocument();
    expect(screen.getByTestId('icono-banco').parentElement).toHaveClass('bg-surface-sunken');
    expect(container.querySelector('svg')).not.toBeInTheDocument();
  });

  it('el distintivo plain no tiñe el logo con el color del movimiento', () => {
    render(
      <MovementRow
        concept="Nómina"
        category="Ingresos"
        dateLabel="1 nov"
        amountMinor={200000}
        currency="EUR"
        type="income"
        icon={<span data-testid="logo-banco" />}
        iconTone="plain"
      />,
    );
    const wrapper = screen.getByTestId('logo-banco').parentElement;
    expect(wrapper).toHaveClass('rounded-full');
    expect(wrapper).not.toHaveClass('bg-status-positive-soft');
    expect(wrapper).not.toHaveClass('text-status-positive-text');
  });

  it('icon={null} oculta por completo el distintivo de la fila', () => {
    const { container } = render(
      <MovementRow
        concept="Nómina"
        category="Ingresos"
        dateLabel="1 nov"
        amountMinor={200000}
        currency="EUR"
        type="income"
        icon={null}
      />,
    );
    expect(container.querySelector('svg')).not.toBeInTheDocument();
    expect(container.querySelector('.h-9')).toBeNull();
    expect(screen.getByText('Nómina')).toBeInTheDocument();
  });

  it('balance summary agrupa divisas y alerta', () => {
    render(
      <BalanceSummary
        totals={[
          { minor: 100000, currency: 'EUR' },
          { minor: 5000, currency: 'USD' },
        ]}
        variant="alert"
        footer="Estimado negativo"
      />,
    );
    expect(screen.getByText('Saldo total')).toBeInTheDocument();
    expect(screen.getByText('Estimado negativo')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-amount]')).toHaveLength(2);
  });

  it('progress expone x de y y estado escrito', () => {
    render(
      <ProgressInstallments
        paid={3}
        total={12}
        label="Portátil · 3 de 12"
        status="overdue"
        percent={25}
        remainingLabel="Quedan 9 cuotas · 450,00 €"
        showStatus
      />,
    );
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3');
    expect(screen.getByText('Atrasado')).toBeInTheDocument();
    expect(screen.getAllByText(/3 de 12/).length).toBeGreaterThan(0);
  });

  it('progress inline expone x de y y tiñe la barra según el estado', () => {
    render(
      <>
        <ProgressInline paid={3} total={12} percent={25} status="on-track" label="Portátil" />
        <ProgressInline paid={2} total={6} percent={33} status="overdue" label="Nevera" />
      </>,
    );
    const bars = screen.getAllByRole('progressbar');
    expect(bars[0]).toHaveAttribute('aria-valuenow', '3');
    expect(bars[0]).toHaveAttribute('aria-label', 'Portátil: 3 de 12');
    const [track, overdueTrack] = bars;
    expect(track?.firstElementChild).toHaveClass('bg-accent-default');
    expect(overdueTrack?.firstElementChild).toHaveClass('bg-status-danger');
    expect(screen.getByText('3 de 12')).toBeInTheDocument();
  });

  it('progress inline pill iguala la cápsula de las recurrentes con un anillo', () => {
    render(
      <ProgressInline
        paid={3}
        total={12}
        percent={25}
        status="on-track"
        label="Portátil"
        variant="pill"
      />,
    );
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3');
    const capsule = screen.getByText('3 de 12').parentElement;
    expect(capsule).toHaveClass('rounded-full');
    expect(capsule).toHaveClass('bg-surface-sunken');
    expect(capsule).toHaveClass('group-hover:bg-surface-raised');
  });

  it('date tile muestra día y mes y anuncia la fecha completa', () => {
    render(<DateTile date="2026-12-15" />);
    const tile = document.querySelector('time[datetime="2026-12-15"]');
    expect(tile).toHaveAttribute('aria-label', '15 de diciembre de 2026');
    expect(tile).toHaveTextContent('15');
    expect(tile).toHaveTextContent('dic');
  });

  it('chart area describe la serie y marca el último valor', () => {
    render(
      <ChartArea
        values={[0, 500, 1200, 3000]}
        labels={['L', 'M', 'X', 'J']}
        ariaLabel="Movimientos de la semana: 30,00 €"
        description="Del lunes al jueves, total 30,00 €. Jueves, 12,00 € acumulados."
      />,
    );
    const chart = screen.getByRole('img', { name: 'Movimientos de la semana: 30,00 €' });
    expect(chart).toHaveAttribute('aria-describedby');
    expect(screen.getByText(/Del lunes al jueves, total 30,00 €/)).toBeInTheDocument();
    expect(screen.getByText('J')).toBeInTheDocument();
    const paths = document.querySelectorAll('svg path');
    expect(paths).toHaveLength(2);
    expect(paths[1]).toHaveAttribute('d', expect.stringContaining('L 100 6'));
    const dot = document.querySelector('[data-chart-point="core"]');
    expect(dot).toBeInTheDocument();
    expect(dot).toHaveClass('rounded-full', 'h-2', 'w-2');
    expect(dot).toHaveStyle({ left: '100%', top: '15%' });
  });

  it('chart area muestra el importe en un tooltip inline', () => {
    render(
      <ChartArea
        values={[500, 1200]}
        labels={['L', 'M']}
        ariaLabel="Movimientos de la semana"
        showLabels={false}
        tooltip={{ label: 'Semana · lun 23 – hoy', value: '12,00 € netos' }}
      />,
    );
    expect(screen.getByText('Semana · lun 23 – hoy')).toBeInTheDocument();
    expect(screen.getByText('12,00 € netos')).toBeInTheDocument();
    expect(screen.queryByText('L')).not.toBeInTheDocument();
  });

  it('chart area admite un solo punto y series en cero', () => {
    const { rerender } = render(
      <ChartArea values={[500]} labels={['L']} ariaLabel="Un día" description="Lunes, 5,00 €" />,
    );
    expect(screen.getByRole('img', { name: 'Un día' })).toBeInTheDocument();
    expect(document.querySelector('[data-chart-point="core"]')).toHaveStyle({ left: '100%' });

    rerender(<ChartArea values={[0, 0]} labels={['L', 'M']} ariaLabel="Sin gastos" />);
    expect(document.querySelector('svg path')?.getAttribute('d')).not.toContain('NaN');
    expect(document.querySelectorAll('[data-chart-point="core"]')).toHaveLength(1);
    expect(document.querySelector('[data-chart-point="halo"]')).toBeInTheDocument();
  });

  it('charts tienen descripción accesible y etiquetas', () => {
    render(<ChartBars values={[10, 20, 5]} labels={['L', 'M', 'X']} ariaLabel="Gasto semanal" />);
    expect(screen.getByRole('img', { name: 'Gasto semanal' })).toBeInTheDocument();
    expect(screen.getByText('X')).toBeInTheDocument();
  });
});

const listAccounts: Account[] = [
  {
    id: 'a1',
    name: 'Cuenta diaria',
    type: 'personal',
    currency: 'EUR',
    initialBalanceMinor: 0,
    includeInTotal: true,
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
  },
];

function listMovement(id: string, date: string, concept: string): Movement {
  return {
    id,
    accountId: 'a1',
    type: 'expense',
    amountMinor: 4500,
    currency: 'EUR',
    date,
    concept,
    category: 'Ocio',
    createdAt: '2026-11-27T10:00:00.000Z',
  };
}

describe('MovementList', () => {
  const movements = [
    listMovement('m1', '2026-11-27', 'Cena'),
    listMovement('m2', '2026-11-26', 'Taxi'),
    listMovement('m3', '2026-11-27', 'Libro'),
  ];

  it('usa una sola estructura agrupada con cabeceras de día en ambos layouts', () => {
    render(
      <MovementList
        movements={movements}
        accounts={listAccounts}
        onSelect={() => {}}
        formatDate={(date) => date}
        formatDayLabel={(date) => `Día ${date}`}
      />,
    );

    expect(document.querySelector('thead')).toBeNull();
    expect(document.querySelectorAll('[data-day-group]')).toHaveLength(4);
    expect(screen.getAllByText('Cena')).toHaveLength(2);
    expect(screen.getAllByText('Día 2026-11-27')).toHaveLength(2);
  });

  it('abre el detalle desde la fila sin ofrecer edición en línea', () => {
    const onSelect = vi.fn();
    render(
      <MovementList
        movements={movements}
        accounts={listAccounts}
        onSelect={onSelect}
        formatDate={(date) => date}
      />,
    );

    const [concept] = screen.getAllByText('Cena');
    if (!concept) throw new Error('No se encontró el concepto en el listado');
    fireEvent.click(concept);
    expect(onSelect).toHaveBeenCalledWith('m1');
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument();
  });

  it('muestra el distintivo de la cuenta salvo cuando hay filtro de cuenta', () => {
    const renderIcon = (account: Account | undefined) =>
      account ? <span data-testid={`icono-${account.id}`} /> : null;
    const { rerender } = render(
      <MovementList
        movements={movements}
        accounts={listAccounts}
        onSelect={() => {}}
        formatDate={(date) => date}
        renderAccountIcon={renderIcon}
      />,
    );
    expect(screen.getAllByTestId('icono-a1')).toHaveLength(6);

    rerender(
      <MovementList
        movements={movements}
        accounts={listAccounts}
        onSelect={() => {}}
        accountFilterActive
        formatDate={(date) => date}
        renderAccountIcon={renderIcon}
      />,
    );
    expect(screen.queryByTestId('icono-a1')).not.toBeInTheDocument();
  });

  it('usa 1 logo y 2 frases apiladas en la fila de escritorio', () => {
    render(
      <MovementList
        movements={movements}
        accounts={listAccounts}
        onSelect={() => {}}
        renderAccountIcon={(account) =>
          account ? <span data-testid={`icono-${account.id}`} /> : null
        }
      />,
    );

    const [icon] = screen.getAllByTestId('icono-a1');
    const concept = screen.getAllByText('Cena')[0]!;
    const category = screen.getAllByText('Ocio')[0]!;
    // El logo es una columna aparte, hermana del bloque de texto.
    expect(icon?.parentElement?.querySelector('[data-concept]')).toBe(concept);
    expect(concept.parentElement).not.toContainElement(icon!);
    // Concepto y categoría son las dos frases del mismo bloque.
    expect(concept.parentElement).toBe(category.parentElement);
    expect(screen.queryByText('Cuenta diaria')).toBeNull();
    const categories = screen.getAllByText('Ocio');
    categories.forEach((category) => expect(category).not.toHaveClass('rounded-full'));
  });

  it('trunca conceptos largos sin empujar el importe fuera de la fila', () => {
    const longConcept =
      'Recibo Paypal Europe S.a.r.l. Et Cie S.c.a Nº Recibo 0049 5943 755 Bbjnybv Ref. Mandato 5by22255zqtd';
    render(
      <MovementList
        movements={[listMovement('m-long', '2026-11-27', longConcept)]}
        accounts={listAccounts}
        onSelect={() => {}}
      />,
    );

    const tables = [...document.querySelectorAll('[data-day-card] table')];
    expect(tables).toHaveLength(2);
    for (const table of tables) expect(table).toHaveClass('table-fixed');

    for (const concept of screen.getAllByText(longConcept)) {
      expect(concept).toHaveClass('truncate');
      expect(concept).toHaveAttribute('title', longConcept);
    }

    const amountCells = [...document.querySelectorAll('[data-day-card] td:last-child')];
    expect(amountCells).toHaveLength(2);
    for (const cell of amountCells) {
      expect(cell.getAttribute('style')).toContain('calc(');
    }
  });

  it('no repite la fecha en las filas ni muestra encabezados de columna', () => {
    render(
      <MovementList
        movements={movements}
        accounts={listAccounts}
        onSelect={() => {}}
        formatDayLabel={(date) => `Día ${date}`}
      />,
    );

    const cells = [...document.querySelectorAll('tbody tr td:first-child')];
    expect(cells).toHaveLength(6);
    expect(
      cells.slice(0, 3).map((cell) => cell.querySelector('[data-concept]')?.textContent),
    ).toEqual(['Cena', 'Libro', 'Taxi']);
    expect(document.querySelector('thead')).toBeNull();
    expect(document.querySelector('tbody th')).toBeNull();
    expect(document.querySelectorAll('[data-day-group]')).toHaveLength(4);
  });
});

describe('BalanceCard', () => {
  it('muestra el saldo y las acciones integradas', () => {
    render(
      <BalanceCard
        label="Saldo total"
        balances={[{ minor: 245001, currency: 'EUR' }]}
        actions={<button type="button">Exportar CSV</button>}
      />,
    );

    expect(screen.getByText('Saldo total')).toBeInTheDocument();
    expect(document.querySelector('[data-balance]')).toBeInTheDocument();
    expect(document.querySelector('[data-amount]')).toHaveTextContent('2.450,01');
    expect(screen.getByRole('button', { name: 'Exportar CSV' })).toBeInTheDocument();
  });

  it('sustituye la etiqueta por el control de cuenta en escritorio', () => {
    render(
      <BalanceCard
        label="Saldo Actual"
        balances={[{ minor: 1000, currency: 'EUR' }]}
        labelControl={<button type="button">Todas las cuentas</button>}
      />,
    );

    const control = screen.getByRole('button', { name: 'Todas las cuentas' });
    expect(control.parentElement).not.toHaveClass('hidden');
    expect(screen.queryByText('Saldo Actual')).toBeNull();
  });

  it('muestra un importe por divisa sin convertir', () => {
    render(
      <BalanceCard
        label="Saldo total"
        balances={[
          { minor: 245001, currency: 'EUR' },
          { minor: 50000, currency: 'JPY' },
        ]}
        actions={<button type="button">Añadir movimiento</button>}
      />,
    );

    expect(document.querySelectorAll('[data-amount]')).toHaveLength(2);
  });

  it('coloca el distintivo opcional en la esquina superior derecha', () => {
    render(
      <BalanceCard
        label="Saldo Total"
        balances={[{ minor: 1000, currency: 'EUR' }]}
        actions={<button type="button">Añadir movimiento</button>}
        icon={<span data-testid="icono-saldo" />}
      />,
    );

    expect(screen.getByTestId('icono-saldo').parentElement).toHaveClass(
      'absolute',
      'right-5',
      'top-2.5',
    );
  });

  it('no muestra signo explícito en el saldo positivo', () => {
    render(
      <BalanceCard
        label="Saldo total"
        balances={[{ minor: 1000, currency: 'EUR' }]}
        actions={<button type="button">Añadir movimiento</button>}
      />,
    );

    expect(document.querySelector('[data-amount]')).toHaveTextContent(/^10,00/);
  });

  it('integra los filtros dentro de la tarjeta cuando se aportan', () => {
    render(
      <BalanceCard
        label="Saldo total"
        balances={[{ minor: 1000, currency: 'EUR' }]}
        actions={<button type="button">Añadir movimiento</button>}
        filters={<input aria-label="Filtro de prueba" />}
      />,
    );

    expect(
      within(document.querySelector('[data-balance]')!).getByLabelText('Filtro de prueba'),
    ).toBeInTheDocument();
  });

  it('muestra un guion cuando no hay saldo', () => {
    render(
      <BalanceCard
        label="Saldo de Cuenta diaria"
        balances={[]}
        actions={<button type="button">Exportar CSV</button>}
      />,
    );

    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
