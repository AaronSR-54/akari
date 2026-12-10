'use client';

import { Logo, cn } from '@akari/ui';

export function HeaderBlur({ open }: { open: boolean }) {
  if (!open) return null;
  return <span aria-hidden="true" className="absolute inset-0 z-20 backdrop-blur-sm" />;
}

export function NavLogo({
  format,
  origin = 'bottom-left',
}: {
  format: 'expanded' | 'initial';
  /** Mantiene la escala anclada al borde izquierdo y al centro vertical en la barra móvil. */
  origin?: 'bottom-left' | 'left';
}) {
  return (
    <span
      className={cn(
        'inline-block scale-[0.8]',
        origin === 'left' ? 'origin-left' : 'origin-bottom-left',
      )}
    >
      <Logo format={format} size="M" />
    </span>
  );
}
