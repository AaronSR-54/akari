'use client';

import type { ReactNode } from 'react';
import { IconBell, IconButton, type IconSize } from '@akari/ui';

export function NotificationsMenu({
  open,
  onToggle,
  count,
  iconSize = 18,
  size = 'md',
  className,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  count: number;
  iconSize?: IconSize;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className="relative">
      <IconButton
        aria-label={
          count === 0 ? 'Avisos' : count === 1 ? 'Avisos, 1 pendiente' : `Avisos, ${count} pendientes`
        }
        aria-haspopup="dialog"
        aria-expanded={open}
        size={size}
        onClick={onToggle}
        icon={
          <span className="relative inline-flex">
            <IconBell size={iconSize} />
            {count > 0 ? (
              <span
                aria-hidden="true"
                data-notification-count={count}
                className="absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-status-danger-text px-1 text-ui-9 text-text-inverse"
              >
                {count > 9 ? '9+' : count}
              </span>
            ) : null}
          </span>
        }
        className={className}
      />
      {children}
    </div>
  );
}
