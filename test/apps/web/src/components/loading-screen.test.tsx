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

  it('publica la duración del ciclo como variable CSS', () => {
    const { container } = render(<LoadingScreen />);

    expect(container.firstElementChild).toHaveStyle({ '--akari-loader-cycle': '3400ms' });
  });

  it('usa la variante integrada por defecto', () => {
    const { container } = render(<LoadingScreen />);

    expect(container.firstElementChild).toHaveClass('akari-loading--page');
    expect(container.firstElementChild).not.toHaveClass('akari-loading--fullscreen');
  });

  it('bloquea el scroll del documento mientras la carga a pantalla completa está visible', () => {
    const { unmount } = render(<LoadingScreen fullscreen />);

    expect(document.documentElement.dataset.loadingLock).toBe('true');

    unmount();

    expect(document.documentElement.dataset.loadingLock).toBeUndefined();
  });

  it('no bloquea el scroll en la variante integrada', () => {
    render(<LoadingScreen />);

    expect(document.documentElement.dataset.loadingLock).toBeUndefined();
  });
});
