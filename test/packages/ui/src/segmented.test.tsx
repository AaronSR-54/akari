import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SlidingTabs } from '@ui/segmented.js';

const options = [
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: 'year', label: 'Año' },
] as const;

describe('SlidingTabs', () => {
  it('expone un tablist accesible con la pestaña activa seleccionada', () => {
    render(<SlidingTabs ariaLabel="Periodo" options={[...options]} value="month" onChange={() => {}} />);

    expect(screen.getByRole('tablist', { name: 'Periodo' })).toHaveAttribute(
      'aria-orientation',
      'horizontal',
    );
    expect(screen.getByRole('tab', { name: 'Mes' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Semana' })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('tab', { name: 'Mes' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Semana' })).toHaveAttribute('tabindex', '-1');
  });

  it('cambia la selección al pulsar y al navegar con el teclado', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<SlidingTabs ariaLabel="Periodo" options={[...options]} value="month" onChange={onChange} />);

    await user.click(screen.getByRole('tab', { name: 'Año' }));
    expect(onChange).toHaveBeenCalledWith('year');

    const month = screen.getByRole('tab', { name: 'Mes' });
    month.focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith('year');
    expect(screen.getByRole('tab', { name: 'Año' })).toHaveFocus();

    await user.keyboard('{Home}');
    expect(onChange).toHaveBeenCalledWith('week');
    expect(screen.getByRole('tab', { name: 'Semana' })).toHaveFocus();

    await user.keyboard('{End}');
    expect(onChange).toHaveBeenLastCalledWith('year');

    await user.keyboard('{Escape}');
    expect(screen.getByRole('tab', { name: 'Año' })).toHaveFocus();
  });

  it('aplica los tamaños y el carril con borde semántico', () => {
    const { container, rerender } = render(
      <SlidingTabs ariaLabel="Periodo" options={[...options]} value="month" onChange={() => {}} />,
    );
    const track = container.querySelector('[role="tablist"]');
    expect(track?.className).toContain('border-border-subtle');
    expect(track?.className).toContain('bg-surface-sunken');
    expect(screen.getByRole('tab', { name: 'Mes' }).className).toContain('text-ui-11-strong');
    expect(container.querySelector('[aria-hidden="true"]')?.className).toContain(
      'motion-reduce:transition-none',
    );

    rerender(
      <SlidingTabs
        ariaLabel="Periodo"
        options={[...options]}
        value="month"
        onChange={() => {}}
        size="sm"
      />,
    );
    expect(screen.getByRole('tab', { name: 'Mes' }).className).toContain('text-ui-10-strong');

    rerender(
      <SlidingTabs
        ariaLabel="Periodo"
        options={[...options]}
        value="month"
        onChange={() => {}}
        size="lg"
      />,
    );
    expect(screen.getByRole('tab', { name: 'Mes' }).className).toContain('px-4');
  });

  it('respeta el estado deshabilitado', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <SlidingTabs
        ariaLabel="Periodo"
        options={[...options]}
        value="month"
        onChange={onChange}
        disabled
      />,
    );

    await user.click(screen.getByRole('tab', { name: 'Año' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
