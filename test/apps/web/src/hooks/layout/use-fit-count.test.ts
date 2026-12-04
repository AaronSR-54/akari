import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFitCount } from '@web/hooks/layout/use-fit-count';

let resizeCallback: (() => void) | null = null;

class ResizeObserverStub {
  constructor(callback: () => void) {
    resizeCallback = callback;
  }
  observe() {}
  disconnect() {}
  unobserve() {}
}

function elementWithHeight(height: number) {
  const element = document.createElement('div');
  Object.defineProperty(element, 'clientHeight', { configurable: true, value: height });
  return element;
}

beforeEach(() => {
  resizeCallback = null;
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useFitCount', () => {
  it('calcula las filas completas que caben', () => {
    const element = elementWithHeight(300);
    const ref = { current: element };
    const { result } = renderHook(() => useFitCount(ref, 50));
    expect(result.current).toBe(6);
  });

  it('respeta el mínimo y devuelve el mínimo si la fila no tiene altura', () => {
    const small = elementWithHeight(20);
    const { result } = renderHook(() => useFitCount({ current: small }, 50));
    expect(result.current).toBe(1);

    const withMinimum = elementWithHeight(20);
    const { result: withMinimumResult } = renderHook(() =>
      useFitCount({ current: withMinimum }, 50, 3),
    );
    expect(withMinimumResult.current).toBe(3);

    const { result: invalidRow } = renderHook(() => useFitCount({ current: small }, 0, 2));
    expect(invalidRow.current).toBe(2);
  });

  it('se recalcula cuando cambia el tamaño del contenedor', () => {
    const element = elementWithHeight(300);
    const ref = { current: element };
    const { result } = renderHook(() => useFitCount(ref, 50));
    expect(result.current).toBe(6);

    Object.defineProperty(element, 'clientHeight', { configurable: true, value: 520 });
    act(() => resizeCallback?.());
    expect(result.current).toBe(10);
  });

  it('vuelve a medir cuando cambia el disparador', () => {
    const element = elementWithHeight(300);
    const ref = { current: element };
    const { result, rerender } = renderHook(
      ({ trigger }) => useFitCount(ref, 50, 1, trigger),
      { initialProps: { trigger: 'a' } },
    );
    expect(result.current).toBe(6);

    Object.defineProperty(element, 'clientHeight', { configurable: true, value: 100 });
    rerender({ trigger: 'b' });
    expect(result.current).toBe(2);
  });
});
