'use client';

import { Logo } from '@akari/ui';

export function HeaderBlur({ open }: { open: boolean }) {
  if (!open) return null;
  return <span aria-hidden="true" className="absolute inset-0 z-20 backdrop-blur-sm" />;
}

export function NavLogo({ format }: { format: 'expanded' | 'initial' }) {
  return (
    <span className="inline-block origin-bottom-left scale-[0.8]">
      <Logo format={format} size="M" />
    </span>
  );
}
