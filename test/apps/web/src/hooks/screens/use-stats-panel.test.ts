import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useStatsPanel } from '@web/hooks/screens/use-stats-panel';

describe('useStatsPanel', () => {
  it('arranca en el mes y en la primera vista', () => {
    const { result } = renderHook(() => useStatsPanel());

    expect(result.current.period).toBe('month');
    expect(result.current.index).toBe(0);
    expect(result.current.title).toBe('Gasto por categoría');
    expect(typeof result.current.onScroll).toBe('function');
    expect(typeof result.current.onKeyDown).toBe('function');
  });

  it('cambia el periodo sin tocar la vista', () => {
    const { result } = renderHook(() => useStatsPanel());

    act(() => result.current.setPeriod('year'));

    expect(result.current.period).toBe('year');
    expect(result.current.index).toBe(0);
  });
});
