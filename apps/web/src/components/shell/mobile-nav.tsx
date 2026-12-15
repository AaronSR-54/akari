'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, cn } from '@akari/ui';
import { mobileNavGeometry } from '../../lib/mobile-nav';
import { isActivePath, isNavItemActive, navItems, type NavItem } from '../../lib/nav';
import { useMovementComposer } from '../../hooks/screens/use-movement-composer';

export function MobileNav() {
  const pathname = usePathname();
  const openMovement = useMovementComposer();
  const items = navItems;
  const addActive = isActivePath(pathname, '/movimientos/nuevo');
  const activeIndex = items.findIndex((item) => isNavItemActive(pathname, item));
  const { hidden, indicatorLeft, indicatorWidth } = mobileNavGeometry(activeIndex, addActive);

  const renderTab = (item: NavItem) => {
    const active = isNavItemActive(pathname, item);
    return (
      <Link
        key={item.label}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative z-10 flex h-14 basis-0 min-w-0 items-center justify-center rounded-full text-ui-9-strong transition-[flex-grow,color] duration-base ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
          active ? 'grow-[2] text-text-primary' : 'grow text-text-tertiary',
        )}
      >
        <span
          className={cn(
            'inline-flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-base ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
            active ? '-translate-y-1.5' : 'translate-y-0',
          )}
        >
          <Icon name={item.icon} size={20} />
        </span>
        <span
          className={cn(
            'absolute inset-x-0 bottom-1.5 truncate text-center transition-opacity duration-base motion-reduce:transition-none',
            active ? 'opacity-100' : 'opacity-0',
          )}
        >
          {item.label}
        </span>
      </Link>
    );
  };
  return (
    <nav
      aria-label="Navegación principal"
      data-floating-nav="true"
      className="safe-bottom fixed inset-x-5 bottom-3 z-40 md:hidden"
    >
      <ul className="relative mx-auto flex items-center rounded-full border border-border-subtle bg-surface-raised/90 px-2 py-1.5 elevation-3 backdrop-blur-sm">
        <span
          data-active-indicator
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1.5 top-1.5 rounded-full bg-surface-sunken transition-[left,width,opacity] duration-base ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none"
          style={{
            left: indicatorLeft,
            width: indicatorWidth,
            opacity: hidden ? 0 : 1,
          }}
        />
        <li className="flex min-w-0 flex-1 items-center">
          {items.slice(0, 2).map(renderTab)}
        </li>
        <li className="mx-2 flex w-14 shrink-0 justify-center">
          <button
            type="button"
            onClick={() => openMovement()}
            aria-label="Añadir movimiento"
            className="bg-accent-default text-accent-ink relative z-10 flex h-14 w-14 -translate-y-3 items-center justify-center rounded-full elevation-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Icon name="add" size={24} />
          </button>
        </li>
        <li className="flex min-w-0 flex-1 items-center">
          {items.slice(2).map(renderTab)}
        </li>
      </ul>
    </nav>
  );
}
