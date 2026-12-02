import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  useBootSequence,
  useIsMobile,
  useSearchShortcut,
} from '@web/components/hooks/use-app-shell';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('hooks del shell', () => {
  it('detecta el breakpoint móvil y escucha sus cambios', () => {
    let listener: (() => void) | undefined;
    const media = {
      matches: false,
      addEventListener: (_event: string, callback: () => void) => {
        listener = callback;
      },
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('matchMedia', () => media);

    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);

    media.matches = true;
    act(() => listener?.());
    expect(result.current).toBe(true);
  });

  it('espera el mínimo, marca la salida y termina el arranque', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ booting }) => useBootSequence(booting), {
      initialProps: { booting: true },
    });

    act(() => vi.advanceTimersByTime(1350));
    expect(result.current).toMatchObject({ bootLeaving: false, bootDone: false });

    rerender({ booting: false });
    expect(result.current.bootLeaving).toBe(true);
    act(() => vi.advanceTimersByTime(160));
    expect(result.current.bootDone).toBe(true);
  });

  it('abre la búsqueda con ⌘K', () => {
    const onOpen = vi.fn();
    renderHook(() => useSearchShortcut(onOpen));

    const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true });
    act(() => {
      window.dispatchEvent(event);
    });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
