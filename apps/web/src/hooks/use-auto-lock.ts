'use client';

import { useEffect } from 'react';

const ACTIVITY_EVENTS: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart'];

/** Bloquea el espacio tras un periodo sin actividad. */
export function useAutoLock({
  enabled,
  minutes,
  onLock,
}: {
  enabled: boolean;
  minutes: number;
  onLock: () => void;
}) {
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const reset = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(onLock, Math.max(1, minutes) * 60_000);
    };
    reset();
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, reset, { passive: true });
    }
    return () => {
      if (timer) clearTimeout(timer);
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, reset);
      }
    };
  }, [enabled, minutes, onLock]);
}
