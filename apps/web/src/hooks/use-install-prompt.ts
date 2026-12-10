'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

type CapacitorWindow = Window & {
  Capacitor?: { isNativePlatform?: () => boolean };
};

type NavigatorWithStandalone = Navigator & { standalone?: boolean };

export type InstallPlatform = 'ios' | 'android' | 'desktop' | 'native' | 'unknown';
export type InstallState = 'prompt' | 'ios' | 'installed' | 'native' | 'unsupported';
export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export type InstallPrompt = {
  canPrompt: boolean;
  isStandalone: boolean;
  isNative: boolean;
  platform: InstallPlatform;
  state: InstallState;
  promptInstall: () => Promise<InstallOutcome>;
};

function isNativePlatform() {
  if (typeof window === 'undefined') return false;
  return Boolean((window as CapacitorWindow).Capacitor?.isNativePlatform?.());
}

function isIos() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1)
  );
}

function detectPlatform(native: boolean): InstallPlatform {
  if (native) return 'native';
  if (typeof navigator === 'undefined') return 'unknown';
  if (isIos()) return 'ios';
  if (/Android/i.test(navigator.userAgent)) return 'android';
  return navigator.userAgent ? 'desktop' : 'unknown';
}

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  const media = window.matchMedia?.('(display-mode: standalone)');
  return Boolean(media?.matches) || (navigator as NavigatorWithStandalone).standalone === true;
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

    const native = isNativePlatform();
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

  const state = useMemo<InstallState>(() => {
    if (isNative) return 'native';
    if (isStandalone) return 'installed';
    if (canPrompt) return 'prompt';
    if (platform === 'ios') return 'ios';
    return 'unsupported';
  }, [canPrompt, isNative, isStandalone, platform]);

  return {
    canPrompt,
    isStandalone,
    isNative,
    platform,
    state,
    promptInstall,
  };
}
