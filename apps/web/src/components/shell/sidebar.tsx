'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar, Icon, IconBell, IconButton, IconSearch, Logo, cn, type IconSize } from '@akari/ui';
import { defaultProfile, initialsFromName } from '../../lib/profile';
import { isActivePath, navItems, type NavItem } from '../nav';
import { useMovementComposer } from '../movement-composer';

export function NotificationsMenu({
  open,
  onToggle,
  count,
  iconSize = 18,
  className,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  count: number;
  iconSize?: IconSize;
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
        size="lg"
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

function NavLogo({ format }: { format: 'expanded' | 'initial' }) {
  return (
    <span className="inline-block origin-bottom-left scale-[0.8]">
      <Logo format={format} size="M" />
    </span>
  );
}

function NavList({
  expanded = true,
  onNavigate,
}: {
  expanded?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-3">
      {navItems.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigate}
              className={cn(
                'flex items-center rounded-full text-ui-12-strong transition-colors duration-fast',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2',
                'h-11 w-full',
                expanded ? 'gap-3 px-3' : 'justify-center',
                active
                  ? 'bg-text-primary text-text-inverse'
                  : 'text-text-secondary hover:bg-surface-sunken hover:text-text-primary',
              )}
            >
              <Icon name={item.icon} size={20} />
              <span className={cn('truncate', !expanded && 'sr-only')}>{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Sidebar({
  pinned,
  onPinnedChange,
  displayName = defaultProfile.displayName,
}: {
  pinned: boolean;
  onPinnedChange: (value: boolean) => void;
  displayName?: string;
}) {
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const asideRef = useRef<HTMLElement>(null);
  const expanded = hovered || pinned || focusWithin;
  const floating = expanded && !pinned;

  useEffect(() => {
    const aside = asideRef.current;
    if (!aside) return;
    const onFocusIn = () => setFocusWithin(true);
    const onFocusOut = (event: FocusEvent) => {
      if (!aside.contains(event.relatedTarget as Node)) setFocusWithin(false);
    };
    aside.addEventListener('focusin', onFocusIn);
    aside.addEventListener('focusout', onFocusOut);
    return () => {
      aside.removeEventListener('focusin', onFocusIn);
      aside.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  return (
    <>
      {floating ? (
        <div
          data-sidebar-scrim
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[35] bg-overlay-scrim/20"
        />
      ) : null}
      <aside
        ref={asideRef}
        role="navigation"
        aria-label="Navegación principal"
        data-expanded={expanded}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={cn(
          'fixed left-4 top-4 z-40 hidden h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface-default px-3 py-5 transition-[width] duration-base lg:flex',
          floating ? 'elevation-3' : 'elevation-1',
          expanded ? 'w-60' : 'w-[76px]',
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <div className={cn('flex h-10 items-center gap-2', expanded ? 'justify-between px-1' : 'justify-center')}>
            {expanded ? (
              <Link
                href="/"
                aria-label="akari, ir al resumen"
                className="rounded-lg focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <NavLogo format="expanded" />
              </Link>
            ) : (
              <Link
                href="/"
                aria-label="akari, ir al resumen"
                className="rounded-lg focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <NavLogo format="initial" />
              </Link>
            )}
            {expanded ? (
              <button
                type="button"
                aria-label={pinned ? 'Colapsar navegación' : 'Expandir navegación'}
                aria-expanded={expanded}
                onClick={() => onPinnedChange(!pinned)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-sunken text-ui-13-strong text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                «
              </button>
            ) : null}
          </div>
          <NavList expanded={expanded} onNavigate={() => setHovered(false)} />
        </div>
        <Link
          href="/ajustes"
          aria-label="Ajustes"
          title="Ajustes"
          className={cn(
            'mt-4 flex items-center gap-3 rounded-lg p-1 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2',
            !expanded && 'justify-center',
          )}
        >
          <Avatar size="md" initials={initialsFromName(displayName)} label={displayName} />
          <span className={cn('min-w-0', !expanded && 'sr-only')}>
            <span className="block truncate text-ui-12-strong text-text-primary">{displayName}</span>
            <span className="block truncate text-ui-10 text-text-secondary">{defaultProfile.subtitle}</span>
          </span>
        </Link>
      </aside>
    </>
  );
}

export function DesktopHeader({
  title,
  meta,
  titleAction,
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
        'fixed right-0 top-0 z-30 hidden h-[72px] items-center justify-between gap-6 bg-surface-canvas/70 px-8 backdrop-blur-xl lg:flex',
        pinned ? 'left-[272px]' : 'left-[108px]',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <h1 className="truncate text-ui-28-bold text-text-primary">{title}</h1>
          {titleAction ? <span className="inline-flex shrink-0">{titleAction}</span> : null}
        </div>
        {meta ? <p className="truncate text-ui-11 text-text-secondary">{meta}</p> : null}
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
        <NotificationsMenu
          open={notificationsOpen}
          onToggle={onToggleNotifications}
          count={notificationCount}
          className="bg-surface-default text-text-primary"
        >
          {notificationsPanel}
        </NotificationsMenu>
      </div>
    </header>
  );
}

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
    <header className="sticky top-0 z-30 hidden w-full bg-surface-canvas lg:-mt-4 lg:block">
      <div className="mx-auto flex h-[72px] w-full max-w-content items-center justify-between gap-4 px-4">
        <Link
          href="/"
          aria-label="akari, ir al resumen"
          className="rounded-lg focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <NavLogo format="expanded" />
        </Link>
        <nav aria-label="Navegación principal" className="flex items-center gap-1">
          {navItems.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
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
          <IconButton aria-label="Buscar" icon={<IconSearch size={20} />} onClick={onOpenSearch} />
          <NotificationsMenu
            open={notificationsOpen}
            onToggle={onToggleNotifications}
            count={notificationCount}
            iconSize={20}
          >
            {notificationsPanel}
          </NotificationsMenu>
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

export function TabletHeader({ displayName = defaultProfile.displayName }: { displayName?: string }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 hidden border-b border-border-subtle bg-surface-default md:block lg:hidden">
      <div className="flex h-16 items-center justify-between gap-6 px-6">
        <div className="flex min-w-0 items-center gap-6">
          <Link
            href="/"
            aria-label="akari, ir al resumen"
            className="rounded-lg focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <NavLogo format="expanded" />
          </Link>
          <nav aria-label="Navegación principal" className="flex items-center gap-1">
            {navItems.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-11 items-center rounded-full px-3.5 text-ui-11-strong transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                    active ? 'bg-text-primary text-text-inverse' : 'text-text-tertiary hover:text-text-primary',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <Link
          href="/ajustes"
          aria-label="Ajustes"
          title="Ajustes"
          className="inline-flex rounded-full p-1 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
        >
          <Avatar size="md" initials={initialsFromName(displayName)} tone="strong" label={displayName} />
        </Link>
      </div>
    </header>
  );
}

export function MobileTopBar({
  onOpenSearch,
  displayName = defaultProfile.displayName,
}: {
  onOpenSearch: () => void;
  displayName?: string;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border-subtle bg-surface-default px-5 md:hidden">
      <Link
        href="/"
        aria-label="akari, ir al resumen"
        className="rounded-lg focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <NavLogo format="expanded" />
      </Link>
      <div className="flex items-center gap-2">
        <IconButton aria-label="Buscar" icon={<IconSearch size={20} />} onClick={onOpenSearch} />
        <Link
          href="/ajustes"
          aria-label="Ajustes"
          title="Ajustes"
          className="inline-flex rounded-full p-1 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
        >
          <Avatar size="md" initials={initialsFromName(displayName)} tone="strong" label={displayName} />
        </Link>
      </div>
    </header>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const openMovement = useMovementComposer();
  const renderTab = (item: NavItem) => {
    const active = isActivePath(pathname, item.href);
    return (
      <li key={item.href} className="flex-1">
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-ui-9-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
            active ? 'text-text-primary' : 'text-text-tertiary',
          )}
        >
          <span
            className={cn(
              'inline-flex h-7 w-12 items-center justify-center rounded-full',
              active && 'bg-text-primary text-text-inverse',
            )}
          >
            <Icon name={item.icon} size={20} />
          </span>
          {item.label}
        </Link>
      </li>
    );
  };
  return (
    <nav
      aria-label="Navegación principal"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-surface-default md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-center justify-around px-2 py-1.5">
        {navItems.slice(0, 2).map(renderTab)}
        <li className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={() => openMovement()}
            aria-label="Añadir movimiento"
            className="bg-accent-default text-accent-ink flex h-14 w-14 -translate-y-3 items-center justify-center rounded-full elevation-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Icon name="add" size={24} />
          </button>
        </li>
        {navItems.slice(2).map(renderTab)}
      </ul>
    </nav>
  );
}
