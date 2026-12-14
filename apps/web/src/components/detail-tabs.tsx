'use client';

import type { ReactNode } from 'react';
import { SlidingTabs, cn, type SegmentedOption } from '@akari/ui';
import { useAnimatedHeight } from '../hooks/layout/use-animated-height';

/**
 * Selector de contenido de un detalle: carril segmentado y panel con altura
 * animada. El estado vive en la pantalla; este patrón solo compone y anuncia.
 */
export function DetailTabs<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  children,
  className,
}: {
  ariaLabel: string;
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  children: ReactNode;
  className?: string;
}) {
  const { contentRef, height } = useAnimatedHeight();
  const activeLabel = options.find((option) => option.value === value)?.label ?? '';

  return (
    <div data-detail-tabs className={cn('flex flex-col gap-4', className)}>
      <SlidingTabs
        ariaLabel={ariaLabel}
        options={options}
        value={value}
        onChange={onChange}
        size="sm"
      />
      <div
        data-animated-height
        className="overflow-hidden transition-[height] duration-slow ease-out motion-reduce:transition-none"
        style={height === undefined ? undefined : { height }}
      >
        <div ref={contentRef}>
          <div
            role="tabpanel"
            aria-label={activeLabel}
            data-detail-panel={value}
            className="flex flex-col gap-2.5"
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
