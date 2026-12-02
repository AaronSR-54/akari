'use client';

import { useRouter } from 'next/navigation';
import { useState, type RefObject } from 'react';
import { useToast } from '@akari/ui';
import { downloadTextFile } from '../../lib/download';
import { storageErrorMessage } from '../../lib/storage-error';
import { useSettingsStorage } from './use-settings-storage';

export type SettingsConfirm = 'reset' | 'demo' | 'import' | null;

/** Acciones de copia, demo y borrado con sus mensajes y navegación. */
export function useSettingsDataActions({
  connected,
  fileRef,
}: {
  connected: boolean;
  fileRef: RefObject<HTMLInputElement | null>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const settingsStorage = useSettingsStorage();
  const [confirm, setConfirm] = useState<SettingsConfirm>(null);

  const exportData = async () => {
    try {
      const json = await settingsStorage.exportBackupJson();
      downloadTextFile(json, `akari-copia-${new Date().toISOString().slice(0, 10)}.json`);
      toast({
        title: 'Copia exportada',
        description: 'Recuerda que no está cifrada.',
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'No se ha podido exportar',
        description: storageErrorMessage(error),
        tone: 'error',
      });
    }
  };

  const importData = async (file: File | null) => {
    if (!file) return;
    if (connected) {
      toast({ title: 'Desconecta la cuenta para importar', tone: 'info' });
      return;
    }
    settingsStorage.setBusy(true);
    try {
      const result = await settingsStorage.importBackupFile(file);
      setConfirm(null);
      toast({
        title: 'Copia importada',
        description: `${result.imported} registros restaurados.`,
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'No se ha podido importar',
        description: error instanceof Error ? error.message : storageErrorMessage(error),
        tone: 'error',
      });
    } finally {
      settingsStorage.setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const loadDemoData = async () => {
    if (connected) {
      toast({ title: 'Desconecta la cuenta para cargar ejemplos', tone: 'info' });
      return;
    }
    settingsStorage.setBusy(true);
    try {
      await settingsStorage.loadDemo();
      setConfirm(null);
      toast({ title: 'Datos de ejemplo cargados', tone: 'success' });
      router.replace('/');
    } catch (error) {
      toast({
        title: 'No se han podido cargar los datos',
        description: storageErrorMessage(error),
        tone: 'error',
      });
      settingsStorage.setBusy(false);
    }
  };

  const resetData = async () => {
    if (connected) {
      toast({ title: 'Desconecta la cuenta para borrar la base local', tone: 'info' });
      return;
    }
    settingsStorage.setBusy(true);
    try {
      await settingsStorage.reset();
      setConfirm(null);
      toast({ title: 'Datos eliminados', tone: 'success' });
      router.replace('/onboarding');
    } catch (error) {
      toast({
        title: 'No se han podido eliminar',
        description: storageErrorMessage(error),
        tone: 'error',
      });
      settingsStorage.setBusy(false);
    }
  };

  return {
    storage: settingsStorage.storage,
    busy: settingsStorage.busy,
    confirm,
    setConfirm,
    exportData,
    importData,
    loadDemoData,
    resetData,
  };
}
