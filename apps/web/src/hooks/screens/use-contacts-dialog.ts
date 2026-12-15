'use client';

import { useCallback, useEffect, useState } from 'react';
import type { SegmentedOption } from '@akari/ui';
import { useContactsManager } from './use-contacts-manager';

export type ContactTab = 'invite' | 'add';

export const contactTabs: Array<SegmentedOption<ContactTab>> = [
  { value: 'invite', label: 'Tu invitación' },
  { value: 'add', label: 'Añadir contacto' },
];

export function useContactsDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const manager = useContactsManager();
  const [tab, setTab] = useState<ContactTab>('invite');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (!open) setScanning(false);
  }, [open]);

  const { add, setError } = manager;

  const close = useCallback(() => {
    setScanning(false);
    setError(null);
    onClose();
  }, [onClose, setError]);

  const scanned = useCallback(
    (text: string) => {
      setScanning(false);
      void add({ code: text }, 'qr');
    },
    [add],
  );

  const toggleScanning = () => setScanning((current) => !current);

  return {
    manager,
    tab,
    setTab,
    scanning,
    toggleScanning,
    scanned,
    close,
  };
}
