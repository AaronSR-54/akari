'use client';

import { useRouter } from 'next/navigation';
import { useState, type RefObject } from 'react';
import { useToast } from '@akari/ui';
import { downloadTextFile } from '../../lib/download';
import { storageErrorMessage } from '../../lib/storage-error';
import { useSettingsStorage, type BackupFile } from './use-settings-storage';

export type SettingsConfirm = 'reset' | 'demo' | 'import-legacy' | null;
export type SettingsPasscodeMode = 'export' | 'import' | null;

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
  const [passcodeMode, setPasscodeMode] = useState<SettingsPasscodeMode>(null);
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [backupFile, setBackupFile] = useState<BackupFile | null>(null);

  const closePasscode = () => {
    setPasscodeMode(null);
    setPasscodeError(null);
  };

  const exportData = () => {
    setPasscodeError(null);
    setPasscodeMode('export');
  };

  const submitExport = async (passcode: string) => {
    try {
      const json = await settingsStorage.exportBackupJson(passcode);
      downloadTextFile(json, `akari-copia-${new Date().toISOString().slice(0, 10)}.json`);
      closePasscode();
      toast({
        title: 'Copia cifrada exportada',
        description: 'El archivo se abre con la contraseña local que acabas de introducir.',
        tone: 'success',
      });
    } catch (error) {
      setPasscodeError(error instanceof Error ? error.message : storageErrorMessage(error));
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
      const read = await settingsStorage.readBackupFile(file);
      setBackupFile(read);
      if (read.kind === 'encrypted') {
        setPasscodeError(null);
        setPasscodeMode('import');
      } else {
        setConfirm('import-legacy');
      }
    } catch (error) {
      toast({
        title: 'No se ha podido importar',
        description: error instanceof Error ? error.message : storageErrorMessage(error),
        tone: 'error',
      });
      if (fileRef.current) fileRef.current.value = '';
    } finally {
      settingsStorage.setBusy(false);
    }
  };

  const submitImport = async (passcode: string) => {
    if (backupFile?.kind !== 'encrypted') return;
    settingsStorage.setBusy(true);
    try {
      const result = await settingsStorage.importEncrypted(backupFile.payload, passcode);
      setPasscodeMode(null);
      setBackupFile(null);
      setPasscodeError(null);
      toast({
        title: 'Copia importada',
        description: `${result.imported} registros restaurados y cifrados en este dispositivo.`,
        tone: 'success',
      });
    } catch (error) {
      setPasscodeError(error instanceof Error ? error.message : storageErrorMessage(error));
    } finally {
      settingsStorage.setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const importLegacy = async () => {
    if (backupFile?.kind !== 'legacy') return;
    settingsStorage.setBusy(true);
    try {
      const result = await settingsStorage.importLegacy(backupFile.payload);
      setConfirm(null);
      setBackupFile(null);
      toast({
        title: 'Copia importada',
        description: `${result.imported} registros restaurados y cifrados en este dispositivo.`,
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
    passcodeMode,
    setPasscodeMode,
    passcodeError,
    exportData,
    submitExport,
    importData,
    submitImport,
    importLegacy,
    loadDemoData,
    resetData,
  };
}
