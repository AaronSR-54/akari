import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMinWidth } from '@web/hooks/layout/use-min-width';

let listeners: Set<() => void>;
let media: { matches: boolean };

beforeEach(() => {
  listeners = new Set();
  media = { matches: true };
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return media.matches;
    },
    media: query,
    addEventListener: (_event: string, callback: () => void) => listeners.add(callback),
    removeEventListener: (_event: string, callback: () => void) => listeners.delete(callback),
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useMinWidth', () => {
  it('empieza en false y se actualiza al montar', () => {
    const { result } = renderHook(() => useMinWidth('(min-width: 1024px)'));
    expect(result.current).toBe(true);
    expect(listeners.size).toBe(1);
  });

  it('reacciona a los cambios de la media query', () => {
    const { result } = renderHook(() => useMinWidth('(min-width: 1024px)'));

    media.matches = false;
    act(() => listeners.forEach((listener) => listener()));
    expect(result.current).toBe(false);

    media.matches = true;
    act(() => listeners.forEach((listener) => listener()));
    expect(result.current).toBe(true);
  });

  it('deja de escuchar al desmontar', () => {
    const { unmount } = renderHook(() => useMinWidth('(min-width: 1024px)'));
    expect(listeners.size).toBe(1);
    unmount();
    expect(listeners.size).toBe(0);
  });
});
