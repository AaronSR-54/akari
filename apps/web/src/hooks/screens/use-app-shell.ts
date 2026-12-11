'use client';

import { useEffect, useState, type RefObject } from 'react';
import { LOADER_BOOT_MIN_MS, LOADER_EXIT_MS, LOADER_FREEZE_MS } from '../../lib/loader';

/** Detecta si la ventana está por debajo del breakpoint móvil. */
export function useIsMobile(query = '(max-width: 767px)') {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);

  return isMobile;
}

/** Secuencia de arranque: espera mínima, salida y pantalla de carga. */
export function useBootSequence(booting: boolean) {
  const [bootExpanded, setBootExpanded] = useState(false);
  const [bootElapsed, setBootElapsed] = useState(false);
  const [bootLeaving, setBootLeaving] = useState(false);
  const [bootDone, setBootDone] = useState(false);

  useEffect(() => {
    // Con movimiento reducido el loader no se anima: se queda en el fotograma
    // compacto y no tiene sentido retener la entrada.
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setBootExpanded(true);
      const timer = window.setTimeout(() => setBootElapsed(true), 0);
      return () => window.clearTimeout(timer);
    }
    // La palabra termina de abrirse al 39,5 %; congelamos el ciclo un poco
    // después para entrar en la app con el logo completo.
    const freeze = window.setTimeout(() => setBootExpanded(true), LOADER_FREEZE_MS);
    const minimum = window.setTimeout(() => setBootElapsed(true), LOADER_BOOT_MIN_MS);
    return () => {
      window.clearTimeout(freeze);
      window.clearTimeout(minimum);
    };
  }, []);

  useEffect(() => {
    if (booting) {
      setBootLeaving(false);
      return;
    }
    if (!bootElapsed || bootDone) return;
    setBootLeaving(true);
    const timer = window.setTimeout(() => setBootDone(true), LOADER_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [booting, bootElapsed, bootDone]);

  useEffect(() => {
    if (!bootDone) return;
    const bridge = (window as Window & { AkariNative?: { bootDone?: () => void } }).AkariNative;
    try {
      bridge?.bootDone?.();
    } catch {
      // En web no hay contenedor nativo.
    }
  }, [bootDone]);

  return { bootExpanded, bootLeaving, bootDone };
}

/** Desvanecido inferior del contenido: activo al hacer scroll y apagado al final. */
export function useScrollFade({
  scrollRef,
  pathname,
}: {
  scrollRef: RefObject<HTMLElement | null>;
  pathname: string | null;
}) {
  const [contentScrolled, setContentScrolled] = useState(false);
  const [contentAtEnd, setContentAtEnd] = useState(false);

  useEffect(() => {
    setContentScrolled(false);
  }, [pathname]);

  // El desvanecido inferior solo tiene sentido mientras quede contenido por
  // debajo; al llegar al final se retira para no atenuar el último widget.
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    let frame = 0;
    const sync = () => {
      const atEnd = element.scrollHeight - element.scrollTop - element.clientHeight <= 2;
      setContentAtEnd((current) => (current === atEnd ? current : atEnd));
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    };
    sync();
    schedule();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    resizeObserver?.observe(element);
    const mutationObserver = new MutationObserver(schedule);
    mutationObserver.observe(element, { childList: true, subtree: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [pathname, scrollRef]);

  return { contentScrolled, setContentScrolled, contentAtEnd, setContentAtEnd };
}

/** Atajo ⌘K / Ctrl+K para abrir la búsqueda. */
export function useSearchShortcut(onOpen: () => void) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpen();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onOpen]);
}
