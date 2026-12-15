'use client';

import { useEffect, useState, type FormEvent } from 'react';

export function useBackupPasscodeDialog({
  open,
  onSubmit,
}: {
  open: boolean;
  onSubmit: (passcode: string) => Promise<void>;
}) {
  const [passcode, setPasscode] = useState('');

  useEffect(() => {
    if (!open) setPasscode('');
  }, [open]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onSubmit(passcode);
  };

  return {
    passcode,
    setPasscode,
    submit,
    confirm: () => void onSubmit(passcode),
  };
}
