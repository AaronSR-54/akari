'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Avatar, IconButton, IconSearch, cn } from '@akari/ui';
import { defaultProfile, initialsFromName } from '../../lib/profile';
import { isNavItemActive, navItems } from '../../lib/nav';
import { HeaderBlur, NavLogo } from './nav-visuals';
import { NotificationsMenu } from './notifications-menu';

export function HeaderNav({
  onOpenSearch,
  displayName = defaultProfile.displayName,
  onToggleNotifications,
  notificationCount,
  notificationsOpen,
  notificationsPanel,
}: {
  onOpenSearch: () => void;
  displayName?: string;
  onToggleNotifications: () => void;
  notificationCount: number;
  notificationsOpen: boolean;
  notificationsPanel?: ReactNode;
}) {
  const pathname = usePathname();
  return (
    <header
      data-header-nav
      className={cn(
        'sticky top-0 hidden w-full bg-surface-canvas md:block lg:-mt-4',
        notificationsOpen ? 'z-50' : 'z-30',
      )}
    >
      <HeaderBlur open={notificationsOpen} />
      <div className="mx-auto flex h-header w-full max-w-content items-center justify-between gap-4 px-4">
        <Link
          href="/"
          aria-label="akari, ir al resumen"
          className="rounded-lg focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <NavLogo format="expanded" origin="left" />
        </Link>
        <nav aria-label="Navegación principal" className="flex items-center gap-1">
          {navItems.map((item) => {
            const active = isNavItemActive(pathname, item);
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-11 items-center rounded-full px-4 text-ui-13-strong transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                  active
                    ? 'bg-accent-default text-accent-ink'
                    : 'text-text-secondary hover:bg-surface-sunken hover:text-text-primary',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-3">
          <IconButton aria-label="Buscar" icon={<IconSearch size={20} />} size="lg" onClick={onOpenSearch} />
          <div className="relative z-30">
            <NotificationsMenu
              open={notificationsOpen}
              onToggle={onToggleNotifications}
              count={notificationCount}
              iconSize={20}
            >
              {notificationsPanel}
            </NotificationsMenu>
          </div>
          <Link
            href="/ajustes"
            aria-label="Ajustes"
            title="Ajustes"
            className="inline-flex rounded-full p-1 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
          >
            <Avatar size="md" initials={initialsFromName(displayName)} label={displayName} />
          </Link>
        </div>
      </div>
    </header>
  );
}
