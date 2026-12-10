import type { CapacitorConfig } from '@capacitor/cli';
import { semanticColors } from '@akari/tokens';

const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();

function fail(message: string): never {
  throw new Error(`Capacitor: ${message}`);
}

if (!serverUrl) {
  fail(
    'define CAPACITOR_SERVER_URL con la URL desplegada de akari (por ejemplo, https://akari.example.com) antes de añadir o sincronizar una plataforma.',
  );
}

let parsed: URL;
try {
  parsed = new URL(serverUrl);
} catch {
  fail(`CAPACITOR_SERVER_URL no es una URL válida: ${serverUrl}.`);
}

if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
  fail(`CAPACITOR_SERVER_URL debe usar http o https, no ${parsed.protocol}.`);
}

if (parsed.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(parsed.hostname)) {
  fail('la app nativa necesita HTTPS; solo se permite HTTP en localhost para desarrollo.');
}

const config: CapacitorConfig = {
  appId: 'com.akarifinance.app',
  appName: 'akari',
  webDir: 'public',
  backgroundColor: semanticColors['surface/canvas']!.light,
  server: {
    url: serverUrl,
    cleartext: parsed.protocol === 'http:',
  },
  ios: {
    contentInset: 'never',
  },
};

export default config;
