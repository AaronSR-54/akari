import type { Metadata, Viewport } from 'next';
import { semanticColors } from '@akari/tokens';
import { themeScript } from '@akari/ui';
import './globals.css';
import { Providers } from '../src/components/providers';
import { NativeBackHandler } from '../src/components/native-back-handler';
import { ServiceWorkerRegistrar } from '../src/components/service-worker-registrar';
import { ViewportSync } from '../src/components/viewport-sync';

export const metadata: Metadata = {
  title: {
    default: 'akari · finanzas tranquilas',
    template: '%s · akari',
  },
  description:
    'akari organiza cuentas, movimientos y gastos compartidos con una experiencia local-first.',
  applicationName: 'akari',
  appleWebApp: {
    capable: true,
    title: 'akari',
    statusBarStyle: 'default',
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: semanticColors['surface/canvas']!.light },
    { media: '(prefers-color-scheme: dark)', color: semanticColors['surface/canvas']!.dark },
  ],
};


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript() }} />
      </head>
      <body>
        <ViewportSync />
        <ServiceWorkerRegistrar />
        <NativeBackHandler />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
