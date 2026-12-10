import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LoadingScreen } from '@web/components/loading-screen';

describe('LoadingScreen', () => {
  it('anuncia la carga y deja el logo animado como decorativo', () => {
    const { container } = render(<LoadingScreen />);

    expect(screen.getByRole('status', { name: 'Cargando contenido' })).toBeInTheDocument();
    expect(container.querySelector('.akari-loading__mark')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.akari-loading__stage')?.textContent).toBe('akarı');
  });

  it('permite personalizar el nombre accesible', () => {
    render(<LoadingScreen label="Preparando tus cuentas" />);

    expect(screen.getByRole('status', { name: 'Preparando tus cuentas' })).toBeInTheDocument();
  });

  it('aplica las variantes de pantalla completa y salida', () => {
    const { container } = render(<LoadingScreen fullscreen leaving />);
    const loader = container.firstElementChild;

    expect(loader).toHaveClass('akari-loading--fullscreen');
    expect(loader).toHaveClass('akari-loading--leaving');
    expect(loader).not.toHaveClass('akari-loading--page');
  });

  it('arranca con la palabra expandida para enlazar con el splash nativo', () => {
    const { container } = render(<LoadingScreen fullscreen holdExpanded />);

    expect(container.firstElementChild).toHaveClass('akari-loading--expanded');
  });

  it('usa la variante integrada por defecto', () => {
    const { container } = render(<LoadingScreen />);

    expect(container.firstElementChild).toHaveClass('akari-loading--page');
    expect(container.firstElementChild).not.toHaveClass('akari-loading--fullscreen');
  });
});
