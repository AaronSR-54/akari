'use client';

import { useState } from 'react';
import type { InstallPrompt } from './use-install-prompt';

export function useInstallCard(install: InstallPrompt) {
  const [installing, setInstalling] = useState(false);

  const handleInstall = async () => {
    setInstalling(true);
    try {
      await install.promptInstall();
    } finally {
      setInstalling(false);
    }
  };

  return { installing, handleInstall };
}
