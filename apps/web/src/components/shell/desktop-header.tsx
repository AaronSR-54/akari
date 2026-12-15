'use client';

import type { ReactNode } from 'react';
import { IconSearch, cn } from '@akari/ui';
import type { BackTarget } from '../../lib/nav';
import { BackLink } from './back-link';
import { NotificationsMenu } from './notifications-menu';
import { HeaderBlur } from './nav-visuals';

export function DesktopHeader({
  title,
  meta,
  titleAction,
  titleNode,
  titleCenter,
  back = null,
  pinned = false,
  onOpenSearch,
  onToggleNotifications,
  notificationCount,
  notificationsOpen,
  notificationsPanel,
}: {
  title: string;
  meta: string;
  titleAction?: ReactNode;
  /** Sustituye el título por un nodo propio, como el selector de cuenta como título. */
  titleNode?: ReactNode;
  /** Nodo centrado en la cabecera, como el selector de vistas de Pagos. */
  titleCenter?: ReactNode;
  /** Subpágina: vuelta plana delante del título. */
  back?: BackTarget | null;
  pinned?: boolean;
  onOpenSearch: () => void;
  onToggleNotifications: () => void;
  notificationCount: number;
  notificationsOpen: boolean;
  notificationsPanel?: ReactNode;
}) {
  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 hidden h-header lg:block',
        notificationsOpen ? 'z-50' : 'z-30',
      )}
    >
      <HeaderBlur open={notificationsOpen} />
      <div
        className={cn(
          'relative flex h-full items-center justify-between gap-6 px-8',
          pinned ? 'ml-content-offset-expanded' : 'ml-content-offset',
        )}
      >
        {titleCenter ? (
          <div className="pointer-events-none absolute inset-0 hidden items-center justify-center xl:flex">
            <div className="pointer-events-auto">{titleCenter}</div>
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {back ? <BackLink target={back} /> : null}
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
            <div className="flex min-w-0 items-center gap-2">
              {titleNode ? (
                titleNode
              ) : (
                <>
                  <h1 className="truncate text-ui-28-bold text-text-primary">{title}</h1>
                  {titleAction ? <span className="inline-flex shrink-0">{titleAction}</span> : null}
                </>
              )}
            </div>
            {meta ? <p className="truncate text-ui-11 text-text-secondary">{meta}</p> : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex h-10 w-60 items-center gap-2 rounded-full border border-border-subtle bg-surface-default px-3.5 text-left text-ui-11 text-text-tertiary transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <IconSearch size={16} />
            <span className="flex-1">Buscar</span>
            <kbd className="rounded border border-border-subtle px-1 text-ui-9">⌘K</kbd>
          </button>
          <div className="relative z-30">
            <NotificationsMenu
              open={notificationsOpen}
              onToggle={onToggleNotifications}
              count={notificationCount}
              className="bg-surface-default text-text-primary"
            >
              {notificationsPanel}
            </NotificationsMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
