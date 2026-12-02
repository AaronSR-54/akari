import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Settings } from '@akari/domain';

const update = vi.hoisted(() => vi.fn());

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: { settings: { update } } }),
}));

import { useProfileEditor } from '@web/components/hooks/use-profile-editor';

const base: Settings = {
  id: 'app',
  theme: 'system',
  shellMode: 'sidebar',
  onboardingCompleted: true,
  demoLoaded: false,
  primaryCurrency: 'EUR',
};

describe('editor de perfil', () => {
  it('carga los borradores y guarda los valores normalizados', async () => {
    update.mockImplementation(async (patch: Partial<Settings>) => ({ ...base, ...patch }));
    const { result } = renderHook(() => useProfileEditor());

    act(() =>
      result.current.start({
        displayName: 'Adrián',
        primaryCurrency: 'EUR',
        primaryIncomeDay: 25,
      }),
    );
    expect(result.current.open).toBe(true);
    expect(result.current.name).toBe('Adrián');
    expect(result.current.incomeDay).toBe('25');

    act(() => result.current.setName('  Ana  '));
    act(() => result.current.setIncomeDay(''));

    let outcome: Awaited<ReturnType<typeof result.current.save>> | undefined;
    await act(async () => {
      outcome = await result.current.save();
    });

    expect(update).toHaveBeenCalledWith({
      displayName: 'Ana',
      primaryCurrency: 'EUR',
      primaryIncomeDay: null,
    });
    expect(outcome).toEqual({ ok: true });
    expect(result.current.open).toBe(false);
    expect(result.current.saving).toBe(false);
  });

  it('mantiene el diálogo abierto y expone el error de validación', async () => {
    update.mockRejectedValue(new Error('El nombre del perfil es obligatorio'));
    const { result } = renderHook(() => useProfileEditor());

    act(() =>
      result.current.start({
        displayName: 'Adrián',
        primaryCurrency: 'EUR',
        primaryIncomeDay: null,
      }),
    );
    act(() => result.current.setName('   '));

    let outcome: Awaited<ReturnType<typeof result.current.save>> | undefined;
    await act(async () => {
      outcome = await result.current.save();
    });

    expect(outcome).toEqual({ ok: false, message: 'El nombre del perfil es obligatorio' });
    expect(result.current.open).toBe(true);
    expect(result.current.error).toBe('El nombre del perfil es obligatorio');
    expect(result.current.saving).toBe(false);
  });
});
