'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { autoRegisterPaymentsEnabled, registerDuePayments } from '@akari/domain';
import { useCloud } from '../../components/cloud-provider';
import { useSettings } from '../../hooks';
import { useData } from '../../components/providers';
import { appNow } from '../../lib/clock';

/**
 * Materializa los pagos periódicos y las cuotas cuya fecha ya llegó.
 * Se ejecuta al arrancar, al volver a la pestaña, después de sincronizar y
 * al cambiar el día. Un fallo de fondo no bloquea la app; el siguiente
 * disparo lo reintenta.
 */
export function useAutoRegisterPayments() {
  const { repositories, ready } = useData();
  const settings = useSettings();
  const cloud = useCloud();
  const enabled = ready && settings !== undefined && autoRegisterPaymentsEnabled(settings);
  const running = useRef(false);
  const [dayTick, setDayTick] = useState(0);

  const run = useCallback(async () => {
    if (!enabled || running.current) return;
    running.current = true;
    try {
      await registerDuePayments(repositories, { today: appNow() });
    } catch {
      // El siguiente disparo vuelve a intentarlo sin interrumpir la interfaz.
    } finally {
      running.current = false;
    }
  }, [enabled, repositories]);

  useEffect(() => {
    void run();
  }, [run, dayTick]);

  useEffect(() => {
    if (!enabled) return;
    const onVisibility = () => {
      if (!document.hidden) void run();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [enabled, run]);

  useEffect(() => {
    if (!enabled || cloud.status !== 'idle') return;
    void run();
  }, [enabled, cloud.status, run]);

  useEffect(() => {
    if (!enabled) return;
    const now = appNow();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      2,
    );
    const delay = Math.max(1000, nextMidnight.getTime() - now.getTime());
    const timer = window.setTimeout(() => setDayTick((value) => value + 1), delay);
    return () => window.clearTimeout(timer);
  }, [enabled, dayTick]);
}
