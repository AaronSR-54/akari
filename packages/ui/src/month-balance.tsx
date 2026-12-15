'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { cn } from './cn.js';

/** Medida de reserva cuando el entorno no calcula layout (servidor, jsdom). */
const FALLBACK_SIZE = { width: 720, height: 160 };
/** Radio de reserva si el token no está disponible en el documento. */
const FALLBACK_CORNER = 14;
/** Radio de las esquinas entre días, de reserva si el token no está. */
const FALLBACK_ROUNDING = 6;
/** Aire entre el saldo más alto de la serie y el borde superior del bloque. */
const TOP_GAP = 0.08;
/** Aire entre el saldo más bajo de la serie y la base del bloque. */
const BOTTOM_GAP = 0.12;
/** Media anchura del detalle flotante (`w-64`). */
const DETAIL_HALF_WIDTH = 128;
/** Separación vertical entre el punto activo y su detalle. */
const DETAIL_GAP = 12;

type Size = { width: number; height: number; corner: number; rounding: number };

const initialSize: Size = {
  width: FALLBACK_SIZE.width,
  height: FALLBACK_SIZE.height,
  corner: FALLBACK_CORNER,
  rounding: FALLBACK_ROUNDING,
};

/** Redondea a centésimas para que el trazado no arrastre decimales largos. */
const num = (value: number) => Math.round(value * 100) / 100;

const useMeasureEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export type MonthBalanceDay = {
  id: string;
  /** Cabecera del detalle, p. ej. «Jueves, 26 de noviembre de 2026». */
  label: string;
  /** Saldo al cierre del día, en la unidad menor de la divisa. */
  balanceMinor: number;
  /** Saldo del día ya formateado. */
  total: string;
  items?: Array<{ id: string; label: string; value: string }>;
  /** Descripción completa para lectores de pantalla. */
  ariaLabel: string;
};

export type MonthBalanceProps = {
  days: MonthBalanceDay[];
  /** Saldo al cierre del mes anterior: base de la serie. */
  openingBalanceMinor: number;
  /** Fecha del cierre anterior para el detalle, p. ej. «Sábado, 31 de octubre de 2026». */
  openingLabel: string;
  /** Saldo de apertura ya formateado. */
  openingTotal: string;
  /** Descripción accesible del cierre anterior. */
  openingAriaLabel: string;
  /** Días transcurridos del mes; limita la serie y la interacción. */
  elapsedDays: number;
  ariaLabel: string;
  className?: string;
};

/** Radios del área y de los giros entre días, leídos de los tokens. */
function readRadii(element: HTMLElement) {
  const read = (token: string, fallback: number) => {
    const parsed = Number.parseFloat(getComputedStyle(element).getPropertyValue(token).trim());
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  };
  return {
    corner: read('--radius-lg', FALLBACK_CORNER),
    rounding: read('--radius-sm', FALLBACK_ROUNDING),
  };
}

/**
 * Evolución del saldo durante el mes: arranca en el saldo de apertura y cada
 * ingreso sube la línea mientras cada gasto la baja. La escala se ajusta al
 * rango real de la serie para que la variación del mes se lea, y el trazado se
 * dibuja sobre la caja medida del bloque, con esquinas circulares y la base
 * apoyada en su borde inferior. Permite recorrer los días transcurridos con el
 * puntero o el teclado para ver sus movimientos.
 */
export function MonthBalance({
  days,
  openingBalanceMinor,
  openingLabel,
  openingTotal,
  openingAriaLabel,
  elapsedDays,
  ariaLabel,
  className,
}: MonthBalanceProps) {
  const gradientId = `month-balance-${useId().replace(/:/g, '')}`;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [pinned, setPinned] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>(initialSize);
  const totalDays = days.length;
  const elapsed = Math.min(Math.max(elapsedDays, 0), totalDays);
  const elapsedDaysList = days.slice(0, elapsed);
  const rawValues = [openingBalanceMinor, ...elapsedDaysList.map((day) => day.balanceMinor)];
  const rawMax = Math.max(...rawValues);
  const span = rawMax - Math.min(...rawValues);
  const flat = span === 0;
  const { width, height, corner, rounding } = size;
  // La serie ocupa un área de dibujo con aire arriba y abajo: el máximo no se
  // pega al borde superior y el mínimo no se pega a la base.
  const plotTop = height * TOP_GAP;
  const plotHeight = height * (1 - TOP_GAP - BOTTOM_GAP);
  const scale = (value: number) =>
    flat ? plotTop + plotHeight / 2 : plotTop + ((rawMax - value) / (span || 1)) * plotHeight;
  const openingY = scale(openingBalanceMinor);
  const lastDay = elapsedDaysList[elapsedDaysList.length - 1];
  const lastDayY = scale(lastDay?.balanceMinor ?? openingBalanceMinor);
  // Solo las esquinas superiores se redondean: la base apoya recta en el borde
  // inferior del bloque y el trazo arranca y termina en las tangentes de arriba.
  const lowestEdgeY = Math.max(openingY, lastDayY);
  const cornerRadius = Math.max(0, Math.min(corner, width / 4, height - lowestEdgeY));
  const plotWidth = width - 2 * cornerRadius;
  // El trazo vive entre las tangentes de las esquinas redondeadas del área:
  // arranca y termina donde empieza el radio, no en los bordes del bloque.
  const openingPoint = { x: cornerRadius, y: openingY };
  const points = [
    openingPoint,
    ...elapsedDaysList.map((day, index) => ({
      x: cornerRadius + (totalDays > 0 ? ((index + 1) / totalDays) * plotWidth : 0),
      y: scale(day.balanceMinor),
    })),
  ];
  // Tramos rectos entre días con el giro redondeado con el mismo radio en cada
  // vértice, también en el pico más alto: la curvatura es idéntica en toda la
  // serie y ningún cambio de dirección queda en ángulo.
  const lineCommands = (() => {
    if (!points.length) return [] as string[];
    const commands = [`M ${num(points[0]!.x)} ${num(points[0]!.y)}`];
    if (points.length === 1) return commands;
    for (let index = 1; index < points.length - 1; index += 1) {
      const previous = points[index - 1]!;
      const current = points[index]!;
      const next = points[index + 1]!;
      const inLength = Math.hypot(current.x - previous.x, current.y - previous.y) || 1;
      const outLength = Math.hypot(next.x - current.x, next.y - current.y) || 1;
      const inRadius = Math.min(rounding, inLength / 2);
      const outRadius = Math.min(rounding, outLength / 2);
      const entryX = current.x - ((current.x - previous.x) / inLength) * inRadius;
      const entryY = current.y - ((current.y - previous.y) / inLength) * inRadius;
      const exitX = current.x + ((next.x - current.x) / outLength) * outRadius;
      const exitY = current.y + ((next.y - current.y) / outLength) * outRadius;
      commands.push(
        `L ${num(entryX)} ${num(entryY)}`,
        `Q ${num(current.x)} ${num(current.y)} ${num(exitX)} ${num(exitY)}`,
      );
    }
    const last = points[points.length - 1]!;
    commands.push(`L ${num(last.x)} ${num(last.y)}`);
    return commands;
  })();
  const line = lineCommands.join(' ');
  const last = points[points.length - 1];
  // Área rellena: entra por la tangente de la esquina superior, sigue la línea
  // y baja recta hasta el borde inferior, sin redondear la base.
  const area =
    lineCommands.length && last
      ? [
          `M 0 ${num(openingPoint.y + cornerRadius)}`,
          `Q 0 ${num(openingPoint.y)} ${num(cornerRadius)} ${num(openingPoint.y)}`,
          ...lineCommands.slice(1),
          `L ${num(width - cornerRadius)} ${num(last.y)}`,
          `Q ${num(width)} ${num(last.y)} ${num(width)} ${num(last.y + cornerRadius)}`,
          `L ${num(width)} ${num(height)}`,
          `L 0 ${num(height)}`,
          'Z',
        ].join(' ')
      : '';
  const selectedIndex = activeIndex ?? (points.length > 0 ? points.length - 1 : null);
  const point = selectedIndex !== null ? points[selectedIndex] : undefined;
  const activeIsOpening = selectedIndex === 0;
  const activeDay =
    selectedIndex !== null && selectedIndex > 0 ? elapsedDaysList[selectedIndex - 1] : undefined;
  const activeVisible = activeIndex !== null && (activeIsOpening || Boolean(activeDay));
  const tooltipAbove = point ? point.y / height > 0.52 : false;

  const select = (index: number) => {
    setActiveIndex(Math.min(Math.max(index, 0), elapsed));
  };

  useMeasureEffect(() => {
    const element = layerRef.current;
    if (!element) return;
    const update = () => {
      const rect = element.getBoundingClientRect();
      const nextWidth = Math.round(rect.width);
      const nextHeight = Math.round(rect.height);
      if (nextWidth <= 0 || nextHeight <= 0) return;
      const radii = readRadii(element);
      setSize((current) =>
        current.width === nextWidth &&
        current.height === nextHeight &&
        current.corner === radii.corner &&
        current.rounding === radii.rounding
          ? current
          : { width: nextWidth, height: nextHeight, ...radii },
      );
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Un toque deja el detalle fijo; tocar fuera lo cierra.
  useEffect(() => {
    if (!pinned) return;
    const onDocumentPointerDown = (event: globalThis.PointerEvent) => {
      if (chartRef.current && !chartRef.current.contains(event.target as Node)) {
        setActiveIndex(null);
        setPinned(false);
      }
    };
    document.addEventListener('pointerdown', onDocumentPointerDown);
    return () => document.removeEventListener('pointerdown', onDocumentPointerDown);
  }, [pinned]);

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') {
      if (pinned) setPinned(false);
    } else if (event.buttons === 0) {
      // En táctil, moverse sin pulsar es scroll, no selección.
      return;
    }
    const rect = layerRef.current?.getBoundingClientRect();
    const usable = rect ? rect.width - 2 * cornerRadius : 0;
    if (!rect || usable <= 0) return;
    const ratio = Math.min(Math.max((event.clientX - rect.left - cornerRadius) / usable, 0), 1);
    select(totalDays > 0 ? Math.round(ratio * totalDays) : 0);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    setPinned(event.pointerType !== 'mouse');
    onPointerMove(event);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = activeIndex ?? Math.max(elapsed, 0);
    const moves: Record<string, number> = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: elapsed,
    };
    if (event.key === 'Escape') {
      setActiveIndex(null);
      setPinned(false);
      return;
    }
    if (!(event.key in moves)) return;
    event.preventDefault();
    select(moves[event.key]!);
  };

  return (
    <div className={cn('flex h-full flex-col', className)}>
      <div
        ref={chartRef}
        role="group"
        tabIndex={0}
        aria-label={`${ariaLabel}. Usa las flechas izquierda y derecha para recorrer los días.`}
        data-chart-pinned={pinned ? 'true' : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerLeave={() => {
          if (!pinned) setActiveIndex(null);
        }}
        onKeyDown={onKeyDown}
        onFocus={() => {
          if (activeIndex === null) setActiveIndex(Math.max(elapsed, 0));
        }}
        onBlur={() => {
          setActiveIndex(null);
          setPinned(false);
        }}
        className="relative min-h-24 w-full flex-1 cursor-default rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <div ref={layerRef} className="absolute inset-y-0 left-2 right-2">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="pointer-events-none h-full w-full"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent-default)" stopOpacity="0.34" />
                <stop offset="100%" stopColor="var(--color-accent-default)" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            {area ? <path d={area} fill={`url(#${gradientId})`} stroke="none" /> : null}
            {line ? (
              <path
                d={line}
                fill="none"
                stroke="var(--color-accent-default)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
          </svg>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute block h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-strong/70"
            style={{ left: `${num(openingPoint.x)}px`, top: `${num(openingPoint.y)}px` }}
          />
          {point ? (
            <>
              <span
                aria-hidden="true"
                data-chart-point="halo"
                className="pointer-events-none absolute block h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-default/20"
                style={{ left: `${num(point.x)}px`, top: `${num(point.y)}px` }}
              />
              <span
                aria-hidden="true"
                data-chart-point="core"
                className="pointer-events-none absolute block h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-strong ring-2 ring-surface-sunken"
                style={{ left: `${num(point.x)}px`, top: `${num(point.y)}px` }}
              />
            </>
          ) : null}
          {activeVisible && point ? (
            <div
              data-testid="month-balance-detail"
              className="pointer-events-none z-30 w-64 rounded-xl border border-border-subtle bg-surface-sunken p-3 shadow-elevation-2"
              style={{
                position: 'absolute',
                left: `clamp(0px, ${num(point.x - DETAIL_HALF_WIDTH)}px, calc(100% - ${DETAIL_HALF_WIDTH * 2}px))`,
                ...(tooltipAbove
                  ? { bottom: `${num(height - point.y + DETAIL_GAP)}px` }
                  : { top: `${num(point.y + DETAIL_GAP)}px` }),
              }}
            >
              <p className="text-ui-11-strong text-text-primary">
                {activeIsOpening ? openingLabel : activeDay?.label}
              </p>
              {activeIsOpening ? (
                <p className="mt-0.5 text-ui-11 text-text-secondary">Cierre del mes anterior</p>
              ) : activeDay?.items && activeDay.items.length > 0 ? (
                <>
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {activeDay.items.slice(0, 4).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-baseline justify-between gap-4 text-ui-11 text-text-primary"
                      >
                        <span className="truncate">{item.label}</span>
                        <span className="whitespace-nowrap font-tabular text-ui-11-strong">
                          {item.value}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {activeDay.items.length > 4 ? (
                    <p className="mt-1 text-ui-10 text-text-secondary">
                      y {activeDay.items.length - 4} más
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="mt-1 text-ui-11 text-text-secondary">Sin movimientos</p>
              )}
              <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-border-subtle pt-2 text-ui-11 text-text-secondary">
                <span>{activeIsOpening ? 'Saldo al cierre' : 'Saldo tras el día'}</span>
                <span className="whitespace-nowrap font-tabular text-ui-12-strong text-text-primary">
                  {activeIsOpening ? openingTotal : activeDay?.total}
                </span>
              </div>
            </div>
          ) : null}
          <p aria-live="polite" className="sr-only">
            {activeVisible ? (activeIsOpening ? openingAriaLabel : activeDay?.ariaLabel ?? '') : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
