'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  detectInstallPlatform,
  isStandaloneDisplay,
  resolveInstallState,
  type InstallOutcome,
  type InstallPlatform,
  type InstallState,
} from '../../lib/install-prompt';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

type CapacitorWindow = Window & {
  Capacitor?: { isNativePlatform?: () => boolean };
};

type NavigatorWithStandalone = Navigator & { standalone?: boolean };

export type { InstallOutcome, InstallPlatform, InstallState };

export type InstallPrompt = {
  canPrompt: boolean;
  isStandalone: boolean;
  isNative: boolean;
  platform: InstallPlatform;
  state: InstallState;
  promptInstall: () => Promise<InstallOutcome>;
};

function detectPlatform(native: boolean): InstallPlatform {
  if (typeof navigator === 'undefined') return native ? 'native' : 'unknown';
  return detectInstallPlatform({
    native,
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
  });
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const media = window.matchMedia?.('(display-mode: standalone)');
  return isStandaloneDisplay({
    matchMediaMatches: Boolean(media?.matches),
    navigatorStandalone: (navigator as NavigatorWithStandalone).standalone,
  });
}

/**
 * Estado de instalación de la PWA. Es headless: la tarjeta de Ajustes solo
 * presenta `state` y llama a `promptInstall` cuando hay un prompt disponible.
 */
export function useInstallPrompt(): InstallPrompt {
  const [canPrompt, setCanPrompt] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isNative, setIsNative] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>('unknown');
  const promptEvent = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const native = Boolean((window as CapacitorWindow).Capacitor?.isNativePlatform?.());
    setIsNative(native);
    setPlatform(detectPlatform(native));
    setIsStandalone(isStandaloneMode());

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      promptEvent.current = event as BeforeInstallPromptEvent;
      setCanPrompt(true);
    };

    const onInstalled = () => {
      promptEvent.current = null;
      setCanPrompt(false);
      setIsStandalone(true);
    };

    const media = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayModeChange = () => setIsStandalone(isStandaloneMode());

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    if (typeof media?.addEventListener === 'function') {
      media.addEventListener('change', onDisplayModeChange);
    } else {
      media?.addListener?.(onDisplayModeChange);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      if (typeof media?.removeEventListener === 'function') {
        media.removeEventListener('change', onDisplayModeChange);
      } else {
        media?.removeListener?.(onDisplayModeChange);
      }
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<InstallOutcome> => {
    const event = promptEvent.current;
    if (!event) return 'unavailable';

    promptEvent.current = null;
    setCanPrompt(false);
    await event.prompt();
    const choice = await event.userChoice;
    if (choice.outcome === 'accepted') setIsStandalone(true);
    return choice.outcome;
  }, []);

  const state = useMemo<InstallState>(
    () => resolveInstallState({ canPrompt, isStandalone, isNative, platform }),
    [canPrompt, isNative, isStandalone, platform],
  );

  return {
    canPrompt,
    isStandalone,
    isNative,
    platform,
    state,
    promptInstall,
  };
}
