'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Avatar, Icon, cn } from '@akari/ui';
import { defaultProfile, initialsFromName } from '../../lib/profile';
import { isNavItemActive, navItems } from '../../lib/nav';
import { NavLogo } from './nav-visuals';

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
        const active = isNavItemActive(pathname, item);
        return (
          <li key={item.label}>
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
          expanded ? 'w-sidebar-expanded' : 'w-sidebar-collapsed',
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
          <div className="flex min-h-0 flex-1 flex-col justify-center">
            <NavList
              expanded={expanded}
              onNavigate={() => setHovered(false)}
            />
          </div>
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
