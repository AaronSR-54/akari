import Link from 'next/link';
import type { ReactNode } from 'react';

export const CONTACT_EMAIL = 'aaronsanzroca@gmail.com';

export const legalLinkClass = 'font-semibold text-accent-strong underline-offset-4 hover:underline';

/** Estructura común de las páginas legales públicas (política y eliminación de cuenta). */
export function LegalDocument({
  title,
  updatedAt,
  children,
}: {
  title: string;
  updatedAt: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-surface-canvas px-4 py-10 sm:py-16">
      <article className="mx-auto flex max-w-3xl flex-col gap-6 rounded-xl border border-border-subtle bg-surface-default p-6 text-ui-14 text-text-secondary sm:p-10">
        <header className="flex flex-col gap-2 border-b border-border-subtle pb-6">
          <p className="text-ui-10-strong uppercase tracking-overline text-text-tertiary">Akari</p>
          <h1 className="text-ui-28-bold text-text-primary">{title}</h1>
          <p className="text-ui-12 text-text-secondary">Última actualización: {updatedAt}.</p>
        </header>

        {children}

        <footer className="flex flex-col gap-2 border-t border-border-subtle pt-6 text-ui-12 text-text-tertiary">
          <p>
            Akari · Contacto:{' '}
            <a className={legalLinkClass} href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </p>
          <p className="flex flex-wrap gap-x-3 gap-y-1">
            <Link href="/privacidad" className={legalLinkClass}>
              Política de privacidad
            </Link>
            <Link href="/" className={legalLinkClass}>
              Volver a Akari
            </Link>
          </p>
        </footer>
      </article>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-ui-18-bold text-text-primary">{title}</h2>
      {children}
    </section>
  );
}

export function LegalSubtitle({ children }: { children: ReactNode }) {
  return <h3 className="text-ui-14-bold text-text-primary">{children}</h3>;
}
