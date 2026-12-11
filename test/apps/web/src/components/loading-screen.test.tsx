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

  it('arranca en el fotograma compacto para enlazar con el splash nativo', () => {
    const { container } = render(<LoadingScreen fullscreen boot />);

    expect(container.firstElementChild).toHaveClass('akari-loading--boot');
    expect(container.firstElementChild).not.toHaveClass('akari-loading--compact');
  });

  it('congela el primer fotograma mientras se abre el espacio local', () => {
    const { container } = render(<LoadingScreen fullscreen compact />);

    expect(container.firstElementChild).toHaveClass('akari-loading--compact');
  });

  it('detiene el arranque con la palabra completa', () => {
    const { container } = render(<LoadingScreen fullscreen boot holdExpanded />);

    expect(container.firstElementChild).toHaveClass('akari-loading--hold');
  });

  it('publica las duraciones del ciclo y de la salida como variables CSS', () => {
    const { container } = render(<LoadingScreen />);

    expect(container.firstElementChild).toHaveStyle({
      '--akari-loader-cycle': '3400ms',
      '--akari-loader-exit': '420ms',
    });
  });

  it('pinta el filo mostaza solo en la pantalla completa', () => {
    const { container, rerender } = render(<LoadingScreen fullscreen />);

    expect(container.querySelector('.akari-loading__edge')).toHaveAttribute('aria-hidden', 'true');

    rerender(<LoadingScreen />);
    expect(container.querySelector('.akari-loading__edge')).toBeNull();
  });

  it('usa la variante integrada por defecto', () => {
    const { container } = render(<LoadingScreen />);

    expect(container.firstElementChild).toHaveClass('akari-loading--page');
    expect(container.firstElementChild).not.toHaveClass('akari-loading--fullscreen');
  });
});
