'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Avatar, IconButton, IconSearch, cn } from '@akari/ui';
import { defaultProfile, initialsFromName } from '../../lib/profile';
import type { BackTarget } from '../../lib/nav';
import { BackLink } from './back-link';
import { HeaderBlur, NavLogo } from './nav-visuals';
import { NotificationsMenu } from './notifications-menu';

export function MobileTopBar({
  onOpenSearch,
  displayName = defaultProfile.displayName,
  onToggleNotifications,
  notificationCount,
  notificationsOpen,
  notificationsPanel,
  scrolled = false,
  back = null,
}: {
  onOpenSearch: () => void;
  displayName?: string;
  onToggleNotifications: () => void;
  notificationCount: number;
  notificationsOpen: boolean;
  notificationsPanel?: ReactNode;
  scrolled?: boolean;
  back?: BackTarget | null;
}) {
  return (
    <>
      <header
        data-mobile-top-bar
        className="safe-top sticky top-0 z-30 -mb-18 flex md:hidden"
      >
        <div className="flex h-18 w-full items-center px-5">
          {back ? (
            <BackLink target={back} bubbled={scrolled} />
          ) : (
            <Link
              href="/"
              aria-label="akari, ir al resumen"
              aria-hidden={scrolled}
              tabIndex={scrolled ? -1 : undefined}
              data-header-logo
              className={cn(
                'rounded-lg transition-opacity duration-fast focus-visible:ring-2 focus-visible:ring-focus-ring',
                scrolled ? 'pointer-events-none opacity-0' : 'opacity-100',
              )}
            >
              <NavLogo format="expanded" origin="left" />
            </Link>
          )}
        </div>
      </header>
      <div
        data-mobile-actions
        className={cn(
          'fixed right-5 safe-top-start z-30 flex h-18 items-center md:hidden',
          notificationsOpen && 'z-50',
        )}
      >
        <div
          data-mobile-actions-pill
          className={cn(
            'relative flex items-center gap-0 rounded-full px-1 py-0.5 transition-colors duration-fast',
            scrolled && 'bg-surface-raised/90 elevation-2',
          )}
        >
          {scrolled ? (
            <span
              aria-hidden="true"
              className="absolute inset-0 -z-10 rounded-full backdrop-blur-sm"
            />
          ) : null}
          <HeaderBlur open={notificationsOpen} />
          <IconButton
            aria-label="Buscar"
            icon={<IconSearch size={24} />}
            onClick={onOpenSearch}
            className="!h-12 !w-12"
          />
          <div className="relative z-30">
            <NotificationsMenu
              open={notificationsOpen}
              onToggle={onToggleNotifications}
              count={notificationCount}
              iconSize={24}
              size="md"
              className="!h-12 !w-12"
            >
              {notificationsPanel}
            </NotificationsMenu>
          </div>
          <Link
            href="/ajustes"
            aria-label="Ajustes"
            title="Ajustes"
            className="ml-2 inline-flex rounded-full p-1 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
          >
            <Avatar size="md" initials={initialsFromName(displayName)} tone="strong" label={displayName} />
          </Link>
        </div>
      </div>
    </>
  );
}
