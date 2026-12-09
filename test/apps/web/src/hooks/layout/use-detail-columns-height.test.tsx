import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { useDetailColumnsHeight } from '@web/hooks/layout/use-detail-columns-height';

function Harness({ resetKey = 'a' }: { resetKey?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useDetailColumnsHeight({ ref, resetKey });
  return (
    <div data-shell-scroll>
      <div ref={ref} data-testid="columns" />
    </div>
  );
}

let desktop = true;

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: desktop,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useDetailColumnsHeight', () => {
  it('estira la columna con el alto disponible en escritorio', () => {
    const { getByTestId } = render(<Harness />);
    const columns = getByTestId('columns');
    const scroll = columns.closest<HTMLElement>('[data-shell-scroll]')!;
    Object.defineProperty(scroll, 'clientHeight', { configurable: true, value: 600 });

    // El efecto ya se ejecutó con un cliente igual a cero; forzamos el recálculo.
    window.dispatchEvent(new Event('resize'));

    expect(columns.style.height).toBe('584px');
  });

  it('no fija altura en móvil y la limpia al cambiar de tamaño', () => {
    const { getByTestId, rerender } = render(<Harness />);
    const scroll = getByTestId('columns').closest<HTMLElement>('[data-shell-scroll]')!;
    Object.defineProperty(scroll, 'clientHeight', { configurable: true, value: 600 });
    window.dispatchEvent(new Event('resize'));
    expect(getByTestId('columns').style.height).toBe('584px');

    desktop = false;
    rerender(<Harness resetKey="movil" />);
    expect(getByTestId('columns').style.height).toBe('');
    desktop = true;
  });

  it('no falla si la columna no vive dentro del shell con scroll', () => {
    function Standalone() {
      const ref = useRef<HTMLDivElement>(null);
      useDetailColumnsHeight({ ref, resetKey: 'a' });
      return <div ref={ref} data-testid="columns" />;
    }

    const { getByTestId } = render(<Standalone />);
    expect(getByTestId('columns').style.height).toBe('');
  });
});
