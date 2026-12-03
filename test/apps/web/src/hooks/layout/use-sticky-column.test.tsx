import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { useStickyColumn } from '@web/hooks/layout/use-sticky-column';

let desktop = true;

function Harness({ height, version = 0 }: { height: number; version?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useStickyColumn(ref, [version]);
  return (
    <div data-shell-scroll data-testid="scroller">
      <div
        ref={(element) => {
          ref.current = element;
          if (element) {
            Object.defineProperty(element, 'offsetHeight', { configurable: true, value: height });
          }
        }}
        data-testid="column"
      />
    </div>
  );
}

function sizeScroller(height: number) {
  const scroller = document.querySelector<HTMLElement>('[data-shell-scroll]')!;
  Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: height });
  window.dispatchEvent(new Event('resize'));
}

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

describe('useStickyColumn', () => {
  it('limita la altura y activa el scroll propio si no cabe', () => {
    const { getByTestId } = render(<Harness height={500} />);
    sizeScroller(300);

    const column = getByTestId('column');
    expect(column.style.maxHeight).toBe('284px');
    expect(column.style.overflowY).toBe('auto');
  });

  it('no toca la columna si cabe en la ventana', () => {
    const { getByTestId } = render(<Harness height={100} />);
    sizeScroller(300);

    const column = getByTestId('column');
    expect(column.style.maxHeight).toBe('');
    expect(column.style.overflowY).toBe('');
  });

  it('no limita en móvil', () => {
    desktop = false;
    const { getByTestId } = render(<Harness height={500} />);
    sizeScroller(300);

    const column = getByTestId('column');
    expect(column.style.maxHeight).toBe('');
    expect(column.style.overflowY).toBe('');
    desktop = true;
  });

  it('retira los estilos cuando la columna vuelve a caber', () => {
    const { getByTestId, rerender } = render(<Harness height={500} />);
    sizeScroller(300);
    expect(getByTestId('column').style.maxHeight).toBe('284px');

    rerender(<Harness height={100} version={1} />);
    expect(getByTestId('column').style.maxHeight).toBe('');
    expect(getByTestId('column').style.overflowY).toBe('');
  });
});
