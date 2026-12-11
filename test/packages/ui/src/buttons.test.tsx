import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button, Fab, IconButton, Link } from '@ui/buttons.js';
import { IconHome } from '@ui/icons.js';

describe('buttons', () => {
  it('renderiza variantes y responde al teclado', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <>
        <Button onClick={onClick}>Guardar</Button>
        <Button variant="secondary">Cancelar</Button>
        <Button variant="tertiary">Saltar</Button>
      </>,
    );
    const primary = screen.getByRole('button', { name: 'Guardar' });
    expect(primary.className).toContain('bg-accent-default');
    expect(primary.className).toContain('h-11');
    await user.tab();
    expect(primary).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('mantiene el ancho y bloquea el envío en loading', () => {
    render(<Button loading>Guardar</Button>);
    const button = screen.getByRole('button', { name: /Cargando: Guardar/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button.className).toContain('min-w-11');
  });

  it('centra el spinner sin desplazar el ancho del texto', () => {
    render(<Button loading>Guardar</Button>);
    const button = screen.getByRole('button', { name: /Cargando: Guardar/i });
    const spinner = button.querySelector('.animate-spin');

    expect(button.className).toContain('relative');
    expect(spinner?.parentElement?.className).toContain('absolute');
    expect(spinner?.parentElement?.className).toContain('inset-0');
  });

  it('la variante danger reproduce las clases del botón destructivo', () => {
    render(<Button variant="danger">Eliminar</Button>);
    const button = screen.getByRole('button', { name: 'Eliminar' });
    expect(button.className).toContain('bg-status-danger');
    expect(button.className).toContain('text-text-inverse');
    expect(button.className).toContain('rounded-full');
  });

  it('IconButton usa apariencia plana por defecto y superficie opcional', () => {
    render(
      <>
        <IconButton aria-label="Plano" icon={<IconHome />} />
        <IconButton aria-label="Con superficie" appearance="surface" icon={<IconHome />} />
      </>,
    );
    const plain = screen.getByRole('button', { name: 'Plano' });
    const surface = screen.getByRole('button', { name: 'Con superficie' });
    expect(plain.className).toContain('text-text-secondary');
    expect(plain.className).not.toContain('bg-surface-default');
    expect(surface.className).toContain('bg-surface-default');
    expect(surface.className).toContain('border-border-subtle');
    expect(surface.className).toContain('text-text-primary');
    expect(surface.className).toContain('h-10');
  });

  it('IconButton ordena sus tamaños de menor a mayor', () => {
    render(
      <>
        <IconButton aria-label="Pequeño" size="sm" icon={<IconHome />} />
        <IconButton aria-label="Medio" size="md" icon={<IconHome />} />
        <IconButton aria-label="Grande" size="lg" icon={<IconHome />} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Pequeño' }).className).toContain('h-8');
    expect(screen.getByRole('button', { name: 'Medio' }).className).toContain('h-10');
    expect(screen.getByRole('button', { name: 'Grande' }).className).toContain('h-11');
  });

  it('IconButton y Fab exponen nombre accesible', () => {    render(
      <>
        <IconButton aria-label="Añadir cuenta" icon={<IconHome />} />
        <Fab aria-label="Nuevo movimiento">+</Fab>
        <Link href="/movimientos">Ver movimientos</Link>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Añadir cuenta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nuevo movimiento' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver movimientos' })).toHaveAttribute('href', '/movimientos');
  });
});
