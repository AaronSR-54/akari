'use client';

import { useRef, useState } from 'react';
import { useToast, useTheme } from '@akari/ui';
import { useSettings } from '../../hooks';
import { useData } from '../../components/providers';
import { useCloud } from '../../components/cloud-provider';
import { storageErrorMessage } from '../../lib/storage-error';
import { resolveProfileName } from '../../lib/profile';
import { useInstallPrompt } from './use-install-prompt';
import { useContactInvite } from './use-contact-invite';
import { useProfileEditor } from './use-profile-editor';
import { useSettingsDataActions } from './use-settings-data-actions';
import { useDemoMode } from './use-demo-mode';

export function useSettingsScreen() {
  const settings = useSettings();
  const install = useInstallPrompt();
  const { repositories } = useData();
  const cloud = useCloud();
  const connected = Boolean(cloud.user);
  const { toast } = useToast();
  const { preference, setPreference } = useTheme();
  const profileEditor = useProfileEditor();
  const contactInvite = useContactInvite();
  const fileRef = useRef<HTMLInputElement>(null);
  const data = useSettingsDataActions({ connected, fileRef });
  const demo = useDemoMode();
  const [contactsOpen, setContactsOpen] = useState(false);
  const [contactQrOpen, setContactQrOpen] = useState(false);

  const profileName =
    resolveProfileName({
      displayName: settings?.displayName,
      demoLoaded: settings?.demoLoaded,
      email: cloud.user?.email,
    }) || 'Sin nombre';

  const update = async (patch: Parameters<typeof repositories.settings.update>[0]) => {
    try {
      await repositories.settings.update(patch);
      toast({ title: 'Ajustes guardados', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se han podido guardar',
        description: storageErrorMessage(error),
        tone: 'error',
      });
    }
  };

  const confirmAction =
    data.confirm === 'demo'
      ? data.loadDemoData
      : data.confirm === 'import-legacy'
        ? data.importLegacy
        : data.resetData;

  const saveProfile = () => {
    void profileEditor.save().then((result) => {
      if (!result.ok) {
        toast({
          title: 'No se ha podido guardar',
          description: result.message,
          tone: 'error',
        });
        return;
      }
      toast({ title: 'Perfil actualizado', tone: 'success' });
    });
  };

  return {
    settings,
    install,
    cloud,
    connected,
    preference,
    setPreference,
    profileEditor,
    contactInvite,
    fileRef,
    data,
    demo,
    profileName,
    update,
    confirmAction,
    contactsOpen,
    setContactsOpen,
    contactQrOpen,
    setContactQrOpen,
    saveProfile,
  };
}
