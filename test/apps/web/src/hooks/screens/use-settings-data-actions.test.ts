import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RefObject } from 'react';

const exportBackupJson = vi.hoisted(() => vi.fn());
const readBackupFile = vi.hoisted(() => vi.fn());
const importEncrypted = vi.hoisted(() => vi.fn());
const importLegacy = vi.hoisted(() => vi.fn());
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
    readBackupFile,
    importEncrypted,
    importLegacy,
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
  for (const fn of [
    exportBackupJson,
    readBackupFile,
    importEncrypted,
    importLegacy,
    loadDemo,
    reset,
    setBusy,
    downloadTextFile,
    replace,
    push,
    toast,
  ]) {
    fn.mockReset();
  }
  exportBackupJson.mockResolvedValue('{}');
  importEncrypted.mockResolvedValue({ imported: 12 });
  importLegacy.mockResolvedValue({ imported: 7 });
  loadDemo.mockResolvedValue(undefined);
  reset.mockResolvedValue(undefined);
});

describe('acciones de datos de Ajustes', () => {
  it('exporta con la contraseña local y avisa de que la copia está cifrada', async () => {
    const { result } = renderHook(() =>
      useSettingsDataActions({ connected: false, fileRef: fileRef() }),
    );

    await act(() => result.current.exportData());
    await act(() => result.current.submitExport('contraseña-larga'));

    expect(exportBackupJson).toHaveBeenCalledWith('contraseña-larga');
    expect(downloadTextFile).toHaveBeenCalledWith('{}', expect.stringContaining('akari-copia-'));
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Copia cifrada exportada' }),
    );
    expect(result.current.passcodeMode).toBeNull();
  });

  it('pide la contraseña para una copia cifrada y la importa', async () => {
    readBackupFile.mockResolvedValue({ kind: 'encrypted', payload: { ciphertext: 'x' } });
    const ref = fileRef();
    const { result } = renderHook(() => useSettingsDataActions({ connected: false, fileRef: ref }));

    await act(() => result.current.importData(new File(['{}'], 'copia.json')));
    expect(result.current.passcodeMode).toBe('import');

    await act(() => result.current.submitImport('contraseña-larga'));
    expect(importEncrypted).toHaveBeenCalledWith({ ciphertext: 'x' }, 'contraseña-larga');
    expect(ref.current?.value).toBe('');
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Copia importada' }),
    );
  });

  it('avisa antes de importar una copia legada sin cifrar', async () => {
    readBackupFile.mockResolvedValue({ kind: 'legacy', payload: { app: 'akari' } });
    const { result } = renderHook(() =>
      useSettingsDataActions({ connected: false, fileRef: fileRef() }),
    );

    await act(() => result.current.importData(new File(['{}'], 'copia.json')));
    expect(result.current.confirm).toBe('import-legacy');
    expect(importLegacy).not.toHaveBeenCalled();

    await act(() => result.current.importLegacy());
    expect(importLegacy).toHaveBeenCalled();
    expect(result.current.confirm).toBeNull();
  });

  it('bloquea la importación con cuenta conectada', async () => {
    const { result } = renderHook(() =>
      useSettingsDataActions({ connected: true, fileRef: fileRef() }),
    );
    await act(() => result.current.importData(new File(['{}'], 'copia.json')));
    expect(readBackupFile).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith({
      title: 'Desconecta la cuenta para importar',
      tone: 'info',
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
