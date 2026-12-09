'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import { easeInOutSmooth, wheelDelta } from '../../lib/carousel';

const WHEEL_THRESHOLD = 40;
/**
 * Un gesto del trackpad dura hasta que deja de emitir deltas: el impulso de
 * macOS sigue llegando después de levantar los dedos. Pasado este silencio se
 * considera un gesto nuevo y se permite otra página.
 */
const WHEEL_GESTURE_GAP_MS = 250;
const DRAG_THRESHOLD_PX = 6;
const MIN_SCROLL_MS = 320;
const MAX_SCROLL_MS = 820;
const SCROLL_MS_PER_PX = 0.55;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Índice del hijo cuyo borde izquierdo queda más cerca del contenedor. */
function nearestPage(element: HTMLElement): number {
  const left = element.getBoundingClientRect().left;
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  Array.from(element.children).forEach((child, childIndex) => {
    const distance = Math.abs(
      (child as HTMLElement).getBoundingClientRect().left - left,
    );
    if (distance < bestDistance) {
      bestDistance = distance;
      best = childIndex;
    }
  });
  return best;
}

function isFormField(target: EventTarget | null): boolean {
  const element = target as Element | null;
  return Boolean(
    element?.closest?.(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""]',
    ),
  );
}

/**
 * Estado compartido de un carrusel horizontal nativo: sigue la página visible
 * con `scroll` y permite saltar a una página concreta. Además ofrece gestos de
 * escritorio: el gesto horizontal de la rueda o el trackpad pasa de página, el
 * ratón puede arrastrar el contenido y las flechas del teclado avanzan con el
 * carrusel enfocado. La rueda vertical no se captura y sigue moviendo la página.
 * No mueve el foco ni bloquea el desplazamiento táctil del navegador.
 */
export function useCarousel(
  count: number,
  externalRef?: RefObject<HTMLDivElement | null>,
) {
  const internalRef = useRef<HTMLDivElement>(null);
  const ref = externalRef ?? internalRef;
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const total = Math.max(count, 1);

  const commit = useCallback((next: number) => {
    indexRef.current = next;
    setIndex(next);
  }, []);

  const animationRef = useRef<number | null>(null);
  const animatingRef = useRef(false);
  // Mientras el ratón arrastra, el índice no se recalcula en cada `scroll`:
  // evita re-renders por frame y el titileo de puntos y cabeceras.
  const draggingRef = useRef(false);

  const cancelAnimation = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    if (animatingRef.current) {
      animatingRef.current = false;
      const element = ref.current;
      if (element) element.style.scrollSnapType = '';
    }
  }, [ref]);

  const goTo = useCallback(
    (next: number) => {
      const element = ref.current;
      if (!element) return;
      const target = Math.max(0, Math.min(total - 1, next));
      const child = element.children[target] as HTMLElement | undefined;
      if (!child) return;
      const left =
        child.getBoundingClientRect().left -
        element.getBoundingClientRect().left +
        element.scrollLeft;

      // El índice salta directo a la página destino: los puntos y la cabecera
      // no se pasean por las páginas intermedias durante la animación.
      cancelAnimation();
      commit(target);

      const distance = left - element.scrollLeft;
      if (prefersReducedMotion() || Math.abs(distance) < 1) {
        if (typeof element.scrollTo === 'function') {
          element.scrollTo({ left, behavior: 'auto' });
        } else {
          element.scrollLeft = left;
        }
        return;
      }

      const duration = Math.min(
        MAX_SCROLL_MS,
        Math.max(MIN_SCROLL_MS, Math.abs(distance) * SCROLL_MS_PER_PX),
      );
      const startLeft = element.scrollLeft;
      const startedAt = performance.now();
      animatingRef.current = true;
      // La animación controla cada frame; el snap nativo pelearía con ella.
      element.style.scrollSnapType = 'none';

      const step = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / duration);
        element.scrollLeft = startLeft + distance * easeInOutSmooth(progress);
        if (progress < 1) {
          animationRef.current = requestAnimationFrame(step);
          return;
        }
        element.scrollLeft = left;
        element.style.scrollSnapType = '';
        animationRef.current = null;
        animatingRef.current = false;
      };
      animationRef.current = requestAnimationFrame(step);
    },
    [cancelAnimation, commit, ref, total],
  );

  const onScroll = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    // Mientras dura un salto programado manda el destino, no la posición
    // intermedia por la que pasa la animación.
    if (animatingRef.current) return;
    // Durante el arrastre el índice se fija al soltar.
    if (draggingRef.current) return;
    commit(Math.min(nearestPage(element), total - 1));
  }, [commit, ref, total]);

  // El gesto horizontal del trackpad cambia de página mientras queden páginas
  // en esa dirección; en los extremos se libera para que la página siga
  // scrolleando. La rueda vertical nunca se captura: mueve la página.
  // React registra `wheel` como pasivo, así que el listener va nativo.
  useEffect(() => {
    const element = ref.current;
    if (!element || total <= 1) return;
    let accumulated = 0;
    let lastWheelAt = Number.NEGATIVE_INFINITY;
    // Un gesto completo mueve una sola página: el impulso del trackpad llega
    // como una ráfaga de deltas y no debe encadenar páginas de golpe.
    let gestureUsed = false;

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isFormField(event.target)) return;
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      const delta = wheelDelta(event);
      if (delta === 0) return;

      const now = Date.now();
      if (now - lastWheelAt > WHEEL_GESTURE_GAP_MS) {
        accumulated = 0;
        gestureUsed = false;
      }
      lastWheelAt = now;

      const direction = delta > 0 ? 1 : -1;
      const current = indexRef.current;
      const canMove = direction > 0 ? current < total - 1 : current > 0;
      if (!canMove) {
        accumulated = 0;
        return;
      }

      // Captura el gesto completo: sin esto la página avanzaría a tirones
      // mientras se acumula el umbral o después de cambiar de página.
      event.preventDefault();
      if (gestureUsed) return;

      if (Math.sign(accumulated) !== direction) accumulated = 0;
      accumulated += delta;
      if (Math.abs(accumulated) < WHEEL_THRESHOLD) return;

      accumulated = 0;
      gestureUsed = true;
      goTo(current + direction);
    };

    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [goTo, ref, total]);

  // Arrastre con ratón: desplaza el contenido y hace snap a la página más
  // cercana al soltar. El snap nativo queda apagado durante el gesto y durante
  // la animación, para que no compita con ella; si no, el navegador salta por
  // su cuenta y el movimiento se ve a tirones. Si hubo movimiento se anula el
  // clic para no abrir un enlace o botón por accidente. En táctil manda el
  // desplazamiento nativo.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let activePointerId: number | null = null;
    let startX = 0;
    let startScrollLeft = 0;
    let pendingScrollLeft = 0;
    let dragging = false;
    let suppressClick = false;
    let frame = 0;

    // Un único desplazamiento por frame: asignar en cada `pointermove` provoca
    // micro-saltos cuando el navegador agrupa varios eventos.
    const applyScroll = () => {
      frame = 0;
      element.scrollLeft = pendingScrollLeft;
    };

    const onClickCapture = (event: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    };

    const onDragStart = (event: DragEvent) => {
      // El carrusel nunca inicia el arrastre nativo de enlaces ni imágenes:
      // el gesto es nuestro y así no aparece la miniatura fantasma.
      event.preventDefault();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (activePointerId !== event.pointerId) return;
      const distance = event.clientX - startX;
      if (!dragging) {
        if (Math.abs(distance) < DRAG_THRESHOLD_PX) return;
        dragging = true;
        draggingRef.current = true;
        // El umbral absorbe los primeros píxeles: el contenido arranca desde
        // la posición actual, sin un salto del tamaño del umbral.
        startX = event.clientX;
        startScrollLeft = element.scrollLeft;
        element.style.scrollSnapType = 'none';
        element.style.scrollBehavior = 'auto';
        element.classList.add('cursor-grabbing');
        element.classList.add('select-none');
      }
      pendingScrollLeft = startScrollLeft - (event.clientX - startX);
      if (frame === 0) frame = requestAnimationFrame(applyScroll);
    };

    const finish = (event: PointerEvent) => {
      if (activePointerId !== event.pointerId) return;
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', finish, true);
      window.removeEventListener('pointercancel', finish, true);
      activePointerId = null;
      element.classList.remove('select-none');
      if (!dragging) return;
      dragging = false;
      if (frame !== 0) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      // `pointercancel` no trae una posición útil: se queda la última del move.
      element.scrollLeft = pendingScrollLeft;
      element.style.scrollBehavior = '';
      element.classList.remove('cursor-grabbing');
      suppressClick = true;
      goTo(nearestPage(element));
      draggingRef.current = false;
      // `goTo` mantiene el snap apagado mientras anima y lo restaura al final;
      // si no hubo animación (salto instantáneo) se restaura aquí.
      if (!animatingRef.current) element.style.scrollSnapType = '';
    };

    const onPointerDown = (event: PointerEvent) => {
      // Cualquier gesto manual interrumpe un salto programado.
      cancelAnimation();
      if (frame !== 0) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      if (isFormField(event.target)) return;
      activePointerId = event.pointerId;
      startX = event.clientX;
      startScrollLeft = element.scrollLeft;
      pendingScrollLeft = startScrollLeft;
      suppressClick = false;
      // Sin selección de texto mientras el puntero está pulsado.
      element.classList.add('select-none');
      window.addEventListener('pointermove', onPointerMove, true);
      window.addEventListener('pointerup', finish, true);
      window.addEventListener('pointercancel', finish, true);
    };

    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('click', onClickCapture, true);
    element.addEventListener('dragstart', onDragStart);
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('click', onClickCapture, true);
      element.removeEventListener('dragstart', onDragStart);
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', finish, true);
      window.removeEventListener('pointercancel', finish, true);
    };
  }, [cancelAnimation, goTo, ref]);

  useEffect(() => cancelAnimation, [cancelAnimation]);

  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        target !== event.currentTarget &&
        target.closest(
          'a, button, input, select, textarea, [contenteditable="true"], [role="button"]',
        )
      ) {
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(indexRef.current + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(indexRef.current - 1);
      }
    },
    [goTo],
  );

  return { ref, index, setIndex, goTo, onScroll, onKeyDown };
}
