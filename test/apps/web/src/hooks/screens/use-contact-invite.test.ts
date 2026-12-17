import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseContactInvite, type Settings } from '@akari/domain';

const state = vi.hoisted(() => {
  const update = vi.fn();
  return {
    update,
    repositories: { settings: { update } } as { settings: { update: typeof update } },
    settings: undefined as Settings | undefined,
    user: null as { email?: string } | null,
    toast: vi.fn(),
  };
});

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: state.repositories }),
}));

vi.mock('@web/components/cloud-provider', () => ({
  useCloud: () => ({ user: state.user }),
}));

vi.mock('@web/hooks', () => ({
  useSettings: () => state.settings,
}));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: state.toast }) };
});

import { useContactInvite } from '@web/hooks/screens/use-contact-invite';

const base: Settings = {
  id: 'app',
  theme: 'system',
  shellMode: 'sidebar',
  onboardingCompleted: true,
  demoLoaded: false,
  primaryCurrency: 'EUR',
  displayName: 'Ana',
};

beforeEach(() => {
  state.update.mockReset();
  state.update.mockResolvedValue(base);
  state.repositories = { settings: { update: state.update } };
  state.settings = { ...base };
  state.user = null;
  state.toast.mockReset();
});

describe('invitación de contacto compartida', () => {
  it('reutiliza el código guardado y copia con confirmación', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    state.settings = { ...base, contactCode: '1234-5678' };

    const { result } = renderHook(() => useContactInvite());

    expect(result.current.code).toBe('1234-5678');
    expect(parseContactInvite(result.current.invite)).toEqual({
      name: 'Ana',
      code: '1234-5678',
    });
    expect(state.update).not.toHaveBeenCalled();

    await act(() => result.current.copyInvite());

    expect(writeText).toHaveBeenCalledWith('1234-5678');
    expect(state.toast).toHaveBeenCalledWith({ title: 'Código copiado', tone: 'success' });
  });

  it('genera un código estable si falta y no lo regenera al cambiar el nombre', async () => {
    const { result, rerender } = renderHook(() => useContactInvite());

    const code = result.current.code;
    expect(code).toMatch(/^\d{4}-\d{4}$/);
    await waitFor(() => expect(state.update).toHaveBeenCalledTimes(1));
    expect(state.update).toHaveBeenCalledWith({ contactCode: code });

    state.settings = { ...base, displayName: 'Luis', contactCode: code };
    rerender();

    expect(result.current.code).toBe(code);
    expect(parseContactInvite(result.current.invite)).toEqual({ name: 'Luis', code });
    expect(state.update).toHaveBeenCalledTimes(1);
  });

  it('no duplica el código cuando dos superficies lo piden a la vez', async () => {
    const first = renderHook(() => useContactInvite());
    const second = renderHook(() => useContactInvite());

    expect(first.result.current.code).toMatch(/^\d{4}-\d{4}$/);
    expect(second.result.current.code).toBe(first.result.current.code);
    await waitFor(() => expect(state.update).toHaveBeenCalledTimes(1));
    expect(parseContactInvite(second.result.current.invite)).toEqual({
      name: 'Ana',
      code: first.result.current.code,
    });
  });
});
