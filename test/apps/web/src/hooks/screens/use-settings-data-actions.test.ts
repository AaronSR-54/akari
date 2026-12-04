import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RefObject } from 'react';

const exportBackupJson = vi.hoisted(() => vi.fn());
const importBackupFile = vi.hoisted(() => vi.fn());
const loadDemo = vi.hoisted(() => vi.fn());
const reset = vi.hoisted(() => vi.fn());
const setBusy = vi.hoisted(() => vi.fn());
const downloadTextFile = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, push }) }));

vi.mock('@web/hooks/screens/use-settings-storage', () => ({
  useSettingsStorage: () => ({
    storage: { available: true, usage: 10, quota: 100, persisted: true, message: 'ok' },
    busy: false,
    setBusy,
    exportBackupJson,
    importBackupFile,
    loadDemo,
    reset,
    refresh: vi.fn(),
  }),
}));

vi.mock('@web/lib/download', () => ({ downloadTextFile }));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useSettingsDataActions } from '@web/hooks/screens/use-settings-data-actions';

function fileRef(): RefObject<HTMLInputElement | null> {
  const input = document.createElement('input');
  input.value = 'copia.json';
  return { current: input };
}

beforeEach(() => {
  for (const fn of [exportBackupJson, importBackupFile, loadDemo, reset, setBusy, downloadTextFile, replace, push, toast]) {
    fn.mockReset();
  }
  exportBackupJson.mockResolvedValue('{}');
  importBackupFile.mockResolvedValue({ imported: 12 });
  loadDemo.mockResolvedValue(undefined);
  reset.mockResolvedValue(undefined);
});

describe('acciones de datos de Ajustes', () => {
  it('exporta el JSON y avisa de que no está cifrado', async () => {
    const { result } = renderHook(() =>
      useSettingsDataActions({ connected: false, fileRef: fileRef() }),
    );

    await act(() => result.current.exportData());

    expect(downloadTextFile).toHaveBeenCalledWith('{}', expect.stringContaining('akari-copia-'));
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Copia exportada',
        description: 'Recuerda que no está cifrada.',
      }),
    );
  });

  it('bloquea la importación con cuenta conectada y limpia el input al importar', async () => {
    const connected = renderHook(() =>
      useSettingsDataActions({ connected: true, fileRef: fileRef() }),
    );
    await act(() => connected.result.current.importData(new File(['{}'], 'copia.json')));
    expect(importBackupFile).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith({
      title: 'Desconecta la cuenta para importar',
      tone: 'info',
    });

    const ref = fileRef();
    const { result } = renderHook(() => useSettingsDataActions({ connected: false, fileRef: ref }));
    await act(() => result.current.importData(new File(['{}'], 'copia.json')));
    expect(importBackupFile).toHaveBeenCalled();
    expect(ref.current?.value).toBe('');
    expect(toast).toHaveBeenCalledWith({
      title: 'Copia importada',
      description: '12 registros restaurados.',
      tone: 'success',
    });
  });

  it('carga ejemplos y borra la base con la navegación correcta', async () => {
    const { result } = renderHook(() =>
      useSettingsDataActions({ connected: false, fileRef: fileRef() }),
    );

    await act(() => result.current.loadDemoData());
    expect(loadDemo).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/');

    await act(() => result.current.resetData());
    expect(reset).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/onboarding');
  });
});
