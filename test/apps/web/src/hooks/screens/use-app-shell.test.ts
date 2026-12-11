import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  useBootSequence,
  useIsMobile,
  useSearchShortcut,
} from '@web/hooks/screens/use-app-shell';
import { LOADER_BOOT_MIN_MS, LOADER_EXIT_MS, LOADER_FREEZE_MS } from '@web/lib/loader';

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

    act(() => vi.advanceTimersByTime(LOADER_FREEZE_MS - 1));
    expect(result.current.bootExpanded).toBe(false);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.bootExpanded).toBe(true);

    act(() => vi.advanceTimersByTime(LOADER_BOOT_MIN_MS - LOADER_FREEZE_MS - 1));
    expect(result.current).toMatchObject({ bootLeaving: false, bootDone: false });

    act(() => vi.advanceTimersByTime(1));
    rerender({ booting: false });
    expect(result.current.bootLeaving).toBe(true);
    act(() => vi.advanceTimersByTime(LOADER_EXIT_MS));
    expect(result.current.bootDone).toBe(true);
  });

  it('no retiene el arranque con movimiento reducido', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const { result } = renderHook(() => useBootSequence(false));

    act(() => vi.advanceTimersByTime(0));

    expect(result.current.bootExpanded).toBe(true);
    expect(result.current.bootLeaving).toBe(true);
  });

  it('avisa al contenedor nativo cuando termina el arranque', () => {
    vi.useFakeTimers();
    const bootDone = vi.fn();
    vi.stubGlobal('AkariNative', { bootDone });
    const { rerender } = renderHook(({ booting }) => useBootSequence(booting), {
      initialProps: { booting: true },
    });

    act(() => vi.advanceTimersByTime(LOADER_BOOT_MIN_MS));
    rerender({ booting: false });
    act(() => vi.advanceTimersByTime(LOADER_EXIT_MS));

    expect(bootDone).toHaveBeenCalledTimes(1);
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
