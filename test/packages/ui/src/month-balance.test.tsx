import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MonthBalance, type MonthBalanceDay } from '@ui/month-balance.js';

const days: MonthBalanceDay[] = [
  {
    id: '2026-11-01',
    label: 'dom 1 nov',
    balanceMinor: 1290000,
    total: '12.900,00 €',
    items: [{ id: 'm1', label: 'Nómina', value: '+2.400,00 €' }],
    ariaLabel: 'domingo 1 de noviembre: saldo 12.900,00 €',
  },
  {
    id: '2026-11-02',
    label: 'lun 2 nov',
    balanceMinor: 1205000,
    total: '12.050,00 €',
    ariaLabel: 'lunes 2 de noviembre: saldo 12.050,00 €',
  },
  {
    id: '2026-11-03',
    label: 'mar 3 nov',
    balanceMinor: 1235000,
    total: '12.350,00 €',
    items: [
      { id: 'm2', label: 'Venta', value: '+350,00 €' },
      { id: 'm3', label: 'Cena', value: '−50,00 €' },
    ],
    ariaLabel: 'martes 3 de noviembre: saldo 12.350,00 €',
  },
  {
    id: '2026-11-04',
    label: 'mié 4 nov',
    balanceMinor: 1235000,
    total: '12.350,00 €',
    ariaLabel: 'miércoles 4 de noviembre: saldo 12.350,00 €',
  },
];

function renderMonth() {
  return render(
    <MonthBalance
      days={days}
      openingBalanceMinor={1200000}
      openingLabel="sáb 31 oct"
      openingTotal="12.000,00 €"
      openingAriaLabel="sábado 31 de octubre: saldo de cierre 12.000,00 €"
      elapsedDays={3}
      ariaLabel="Saldo del mes por día"
    />,
  );
}

function lineOf(container: HTMLElement) {
  return container.querySelector('svg path[fill="none"]')?.getAttribute('d') ?? '';
}

function areaOf(container: HTMLElement) {
  return container.querySelector('svg path[fill^="url"]')?.getAttribute('d') ?? '';
}

function viewBoxOf(container: HTMLElement) {
  const parts = (container.querySelector('svg')?.getAttribute('viewBox') ?? '').split(' ').map(Number);
  return { width: parts[2] ?? 0, height: parts[3] ?? 0 };
}

/** Ordenadas de los vértices: inicio, controles de los giros redondeados y final. */
function vertexYs(path: string) {
  const ys: number[] = [];
  const start = path.match(/^M [\d.-]+ ([\d.-]+)/);
  if (start) ys.push(Number(start[1]));
  for (const match of path.matchAll(/Q [\d.-]+ ([\d.-]+) [\d.-]+ [\d.-]+/g)) {
    ys.push(Number(match[1]));
  }
  const tail = path.match(/L [\d.-]+ ([\d.-]+)$/);
  if (tail) ys.push(Number(tail[1]));
  return ys;
}

const rect = (width: number, height: number): DOMRect =>
  ({
    left: 0,
    top: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  }) as DOMRect;

describe('month balance', () => {
  it('no muestra textos de cabecera', () => {
    renderMonth();
    expect(screen.queryByText(/Base 1 nov/)).not.toBeInTheDocument();
    expect(screen.queryByText('Saldo del mes')).not.toBeInTheDocument();
    expect(screen.queryByText(/Día 3 de 30/)).not.toBeInTheDocument();
    expect(screen.queryByText(/31 oct/)).not.toBeInTheDocument();
  });

  it('deja 8 px de espacio a cada lado del trazado sin reducir el área interactiva', () => {
    const { container } = renderMonth();
    const layer = container.querySelector('svg')?.parentElement;
    expect(layer).toHaveClass('inset-y-0', 'left-2', 'right-2');
    expect(layer).not.toHaveClass('inset-0');
    expect(screen.getByRole('group', { name: /Saldo del mes por día/ })).toHaveClass('w-full');
  });

  it('recorre los días transcurridos con el teclado y muestra el saldo', async () => {
    const user = userEvent.setup();
    renderMonth();
    const chart = screen.getByRole('group', { name: /Saldo del mes por día/ });

    await user.tab();
    expect(chart).toHaveFocus();
    expect(screen.getByText('mar 3 nov')).toBeInTheDocument();
    expect(screen.getByText('Saldo tras el día')).toBeInTheDocument();
    expect(screen.getByText('12.350,00 €')).toBeInTheDocument();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByText('lun 2 nov')).toBeInTheDocument();
    expect(screen.getByText('Sin movimientos')).toBeInTheDocument();

    await user.keyboard('{Home}');
    expect(screen.getByText('sáb 31 oct')).toBeInTheDocument();
    expect(screen.getByText('Cierre del mes anterior')).toBeInTheDocument();
    expect(screen.getByText('Saldo al cierre')).toBeInTheDocument();
    expect(screen.getByText('12.000,00 €')).toBeInTheDocument();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByText('dom 1 nov')).toBeInTheDocument();
    expect(screen.getByText('Nómina')).toBeInTheDocument();

    await user.keyboard('{End}');
    expect(screen.getByText('mar 3 nov')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByText('Saldo tras el día')).not.toBeInTheDocument();
  });

  it('deja el detalle fijo al tocar y lo cierra al tocar fuera', () => {
    const { container } = renderMonth();
    const chart = screen.getByRole('group', { name: /Saldo del mes por día/ });
    const layer = container.querySelector('svg')?.parentElement as HTMLElement;
    vi.spyOn(layer, 'getBoundingClientRect').mockReturnValue(rect(300, 100));

    fireEvent.pointerDown(chart, {
      pointerType: 'touch',
      clientX: 150,
      clientY: 50,
      buttons: 1,
    });
    expect(screen.getByTestId('month-balance-detail')).toBeInTheDocument();
    expect(chart).toHaveAttribute('data-chart-pinned', 'true');

    // Soltar el dedo no cierra el detalle.
    fireEvent.pointerLeave(chart, { pointerType: 'touch' });
    expect(screen.getByTestId('month-balance-detail')).toBeInTheDocument();

    // Tocar fuera sí lo cierra.
    fireEvent.pointerDown(document.body, { pointerType: 'touch' });
    expect(screen.queryByTestId('month-balance-detail')).not.toBeInTheDocument();
  });

  it('el detalle usa el fondo de los bloques de cuenta y texto legible', async () => {
    const user = userEvent.setup();
    const { container } = renderMonth();
    await user.tab();
    const detail = screen.getByTestId('month-balance-detail');
    expect(detail).toHaveClass('bg-surface-sunken', 'border-border-subtle', 'rounded-xl');
    expect(detail.className).not.toContain('bg-surface-inverse');
    expect(detail.querySelector('.text-text-inverse')).toBeNull();
    expect(detail.querySelector('.text-ui-11-strong')).not.toBeNull();
    expect(container.querySelector('[data-chart-point="core"]')).toHaveClass(
      'ring-surface-sunken',
    );
  });

  it('dibuja cada día a su saldo real y deja aire sobre el máximo', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(400, 100));
    const { container } = render(
      <MonthBalance
        days={[
          { id: 'a', label: 'dom 1 nov', balanceMinor: 110000, total: '1.100,00 €', ariaLabel: 'a' },
          { id: 'b', label: 'lun 2 nov', balanceMinor: 100000, total: '1.000,00 €', ariaLabel: 'b' },
          { id: 'c', label: 'mar 3 nov', balanceMinor: 100000, total: '1.000,00 €', ariaLabel: 'c' },
        ]}
        openingBalanceMinor={100000}
        openingLabel="sáb 31 oct"
        openingTotal="1.000,00 €"
        openingAriaLabel="sábado 31 de octubre: saldo de cierre 1.000,00 €"
        elapsedDays={3}
        ariaLabel="Saldo del mes por día"
      />,
    );
    const ys = vertexYs(lineOf(container));
    // El máximo real (1.100) queda en el 8 % de aire superior, no pegado al borde.
    expect(Math.min(...ys)).toBeCloseTo(8, 0);
    // La apertura, el segundo día y el tercero comparten saldo (1.000): misma altura.
    expect(ys[0]).toBeCloseTo(88, 0);
    expect(ys[2]).toBeCloseTo(ys[0]!, 1);
    expect(ys[3]).toBeCloseTo(ys[0]!, 1);
  });

  it('ajusta la escala al rango real de la serie', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(400, 100));
    const { container } = render(
      <MonthBalance
        days={[
          { id: 'a', label: 'dom 1 nov', balanceMinor: 80000, total: '800,00 €', ariaLabel: 'a' },
          { id: 'b', label: 'lun 2 nov', balanceMinor: 70000, total: '700,00 €', ariaLabel: 'b' },
          { id: 'c', label: 'mar 3 nov', balanceMinor: 60000, total: '600,00 €', ariaLabel: 'c' },
        ]}
        openingBalanceMinor={90000}
        openingLabel="sáb 31 oct"
        openingTotal="900,00 €"
        openingAriaLabel="sábado 31 de octubre: saldo de cierre 900,00 €"
        elapsedDays={3}
        ariaLabel="Saldo del mes por día"
      />,
    );
    const ys = vertexYs(lineOf(container));
    expect(ys).toHaveLength(4);
    // Cada tramo de 100 € ocupa la misma altura.
    expect(ys[1]).toBeCloseTo(34.67, 1);
    expect(ys[2]! - ys[1]!).toBeCloseTo(ys[3]! - ys[2]!, 1);
    // El saldo más bajo deja aire sobre la base: no se pega al borde inferior.
    expect(ys[3]).toBeCloseTo(88, 0);
  });

  it('dibuja la serie plana y centrada cuando todos los saldos coinciden', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(400, 100));
    const { container } = render(
      <MonthBalance
        days={[
          {
            id: '2026-11-01',
            label: 'dom 1 nov',
            balanceMinor: 100000,
            total: '1.000,00 €',
            ariaLabel: 'domingo 1 de noviembre: saldo 1.000,00 €',
          },
        ]}
        openingBalanceMinor={100000}
        openingLabel="sáb 31 oct"
        openingTotal="1.000,00 €"
        openingAriaLabel="sábado 31 de octubre: saldo de cierre 1.000,00 €"
        elapsedDays={1}
        ariaLabel="Saldo del mes por día"
      />,
    );
    const path = lineOf(container);
    expect(path).toMatch(/^M [\d.]+ 48 L [\d.]+ 48$/);
  });

  it('redondea cada giro con el mismo radio y sin salirse del área de dibujo', () => {
    const { container } = renderMonth();
    const line = lineOf(container);
    expect(line).toMatch(/^M \d/);
    // Un giro redondeado por cada día interior, sin tramos curvos sueltos.
    expect(line.match(/Q /g)).toHaveLength(2);
    expect(line).not.toMatch(/C /);
    expect(line).not.toMatch(/-\d/);
    const ys = vertexYs(line);
    expect(ys).toHaveLength(4);
    expect(new Set(ys).size).toBeGreaterThan(1);
  });

  it('el trazo arranca y termina en las tangentes de las esquinas', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(400, 120));
    const { container } = render(
      <MonthBalance
        days={[
          { id: 'a', label: 'dom 1 nov', balanceMinor: 1200000, total: '12.000,00 €', ariaLabel: 'a' },
          { id: 'b', label: 'lun 2 nov', balanceMinor: 1150000, total: '11.500,00 €', ariaLabel: 'b' },
          { id: 'c', label: 'mar 3 nov', balanceMinor: 1250000, total: '12.500,00 €', ariaLabel: 'c' },
        ]}
        openingBalanceMinor={1300000}
        openingLabel="sáb 31 oct"
        openingTotal="13.000,00 €"
        openingAriaLabel="sábado 31 de octubre: saldo de cierre 13.000,00 €"
        elapsedDays={3}
        ariaLabel="Saldo del mes por día"
      />,
    );
    const line = lineOf(container);
    const area = areaOf(container);
    expect(area.startsWith('M 0 23.6 Q 0 9.6 14 9.6')).toBe(true);
    expect(line.startsWith('M 14 9.6')).toBe(true);
    expect(line).toMatch(/386 [\d.]+$/);
    expect(area).toContain(`Q 400 `);
  });

  it('la línea usa el acento mostaza', () => {
    const { container } = renderMonth();
    expect(container.querySelector('path[fill="none"]')).toHaveAttribute(
      'stroke',
      'var(--color-accent-default)',
    );
  });

  it('redondea solo las esquinas superiores del área cuando el mes sigue abierto', () => {
    const { container } = renderMonth();
    const area = areaOf(container);
    const { width, height } = viewBoxOf(container);
    expect(area).toContain(`Q 0 `);
    expect(area).toContain(`Q ${width} `);
    expect(area).toContain(`L ${width} ${height} L 0 ${height} Z`);
  });

  it('redondea solo las esquinas superiores también con el mes completo', () => {
    const { container } = render(
      <MonthBalance
        days={days}
        openingBalanceMinor={1200000}
        openingLabel="sáb 31 oct"
        openingTotal="12.000,00 €"
        openingAriaLabel="sábado 31 de octubre: saldo de cierre 12.000,00 €"
        elapsedDays={4}
        ariaLabel="Saldo del mes por día"
      />,
    );
    const area = areaOf(container);
    const { width, height } = viewBoxOf(container);
    expect(area).toContain(`Q 0 `);
    expect(area).toContain(`Q ${width} `);
    expect(area).toContain(`L ${width} ${height} L 0 ${height} Z`);
  });

  it('apoya la base del área recta en el borde inferior medido', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(400, 120));
    const { container } = renderMonth();
    const { width, height } = viewBoxOf(container);
    expect({ width, height }).toEqual({ width: 400, height: 120 });
    const area = areaOf(container);
    expect(area).toContain(`L ${width} ${height} L 0 ${height} Z`);
    // Sin redondeo en la base: ninguna curva toca el borde inferior.
    expect(area).not.toMatch(new RegExp(`Q [\\d.]+ ${height} `));
  });

  it('ajusta el radio de las esquinas superiores al aire disponible', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(400, 120));
    const { container } = render(
      <MonthBalance
        days={[
          { id: 'a', label: 'dom 1 nov', balanceMinor: 900000, total: '9.000,00 €', ariaLabel: 'a' },
        ]}
        openingBalanceMinor={1300000}
        openingLabel="sáb 31 oct"
        openingTotal="13.000,00 €"
        openingAriaLabel="sábado 31 de octubre: saldo de cierre 13.000,00 €"
        elapsedDays={1}
        ariaLabel="Saldo del mes por día"
      />,
    );
    const area = areaOf(container);
    const line = lineOf(container);
    const topLeft = area.match(/^M 0 ([\d.]+) Q 0 ([\d.]+) ([\d.]+) ([\d.]+)/);
    expect(topLeft).not.toBeNull();
    const radius = Number(topLeft?.[3] ?? 0);
    // El trazo termina en la tangente del radio y la base sigue recta.
    expect(radius).toBeGreaterThan(0);
    expect(radius).toBeLessThanOrEqual(14);
    expect(line).toMatch(new RegExp(`${400 - radius} [\\d.]+$`));
    expect(area).toContain(`L 400 120 L 0 120 Z`);
  });

  it('empieza en el cierre del mes anterior y sigue con el día 1', () => {
    const { container } = render(
      <MonthBalance
        days={days}
        openingBalanceMinor={1200000}
        openingLabel="sáb 31 oct"
        openingTotal="12.000,00 €"
        openingAriaLabel="sábado 31 de octubre: saldo de cierre 12.000,00 €"
        elapsedDays={1}
        ariaLabel="Saldo del mes por día"
      />,
    );
    const line = container.querySelector('path[fill="none"]');
    expect(line?.getAttribute('d')).toMatch(/^M [\d.]+ /);
    expect(line?.getAttribute('d')).toContain('L');
    expect(screen.queryByText(/31 oct/)).not.toBeInTheDocument();
  });

  it('no permite seleccionar días futuros y anuncia el día activo', async () => {
    const user = userEvent.setup();
    renderMonth();

    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByText('mar 3 nov')).toBeInTheDocument();
    expect(screen.queryByText('mié 4 nov')).not.toBeInTheDocument();
    expect(screen.getByText(/martes 3 de noviembre/)).toBeInTheDocument();
  });
});
