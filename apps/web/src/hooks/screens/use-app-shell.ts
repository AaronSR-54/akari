'use client';

import { useEffect, useState, type RefObject } from 'react';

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
  const [bootElapsed, setBootElapsed] = useState(false);
  const [bootLeaving, setBootLeaving] = useState(false);
  const [bootDone, setBootDone] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setBootElapsed(true), 1350);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (booting) {
      setBootLeaving(false);
      return;
    }
    if (!bootElapsed || bootDone) return;
    setBootLeaving(true);
    const timer = window.setTimeout(() => setBootDone(true), 160);
    return () => window.clearTimeout(timer);
  }, [booting, bootElapsed, bootDone]);

  return { bootLeaving, bootDone };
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
