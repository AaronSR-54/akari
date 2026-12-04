import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton } from '@ui/states.js';
import { StatePage, type StateType } from '@ui/states.js';
import { Button } from '@ui/buttons.js';

const types: StateType[] = ['empty', 'error', 'offline', 'insufficient', 'success'];

describe('states', () => {
  it('cada tipo de estado explica la situación y ofrece acción', () => {
    for (const type of types) {
      const { unmount } = render(
        <StatePage
          type={type}
          title={`Estado ${type}`}
          description="Explicación y siguiente paso."
          primaryAction={<Button>Continuar</Button>}
        />,
      );
      expect(screen.getByRole('heading', { name: `Estado ${type}` })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
      unmount();
    }
  });

  it('los esqueletos conservan la forma del contenido', () => {
    for (const type of ['text', 'list', 'card'] as const) {
      const { unmount } = render(<Skeleton type={type} />);
      expect(screen.getByRole('status')).toHaveAccessibleName('Cargando contenido');
      unmount();
    }
  });

  it('el panel ocupa el ancho disponible y el inline conserva su ancho máximo', () => {
    const { container, rerender } = render(
      <StatePage type="empty" title="Sin datos" description="Añade el primero." layout="panel" />,
    );
    const state = container.firstElementChild as HTMLElement;
    expect(state.className).toContain('w-full');
    expect(state.className).toContain('max-w-none');
    expect(state.className).toContain('flex-1');
    expect(state.className).toContain('min-h-80');

    rerender(<StatePage type="empty" title="Sin datos" description="Añade el primero." />);
    expect(state.className).toContain('max-w-state');
    expect(state.className).not.toContain('max-w-none');
    expect(state.className).toContain('mx-auto');
  });
});
