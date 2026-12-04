import { webcrypto } from 'node:crypto';
import * as matchers from '@testing-library/jest-dom/matchers';
import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';
import { toHaveNoViolations } from 'jest-axe';

// jsdom no expone crypto.subtle; el navegador real sí. Se usa el de Node para
// que las pruebas de cifrado ejerciten la misma API.
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, 'crypto', {
    value: webcrypto,
    configurable: true,
    writable: true,
  });
}

expect.extend(matchers);
expect.extend(toHaveNoViolations);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom no trae BroadcastChannel; se usa uno en memoria para las pruebas de
// bloqueo entre pestañas.
if (!globalThis.BroadcastChannel) {
  const channels = new Map<string, Set<MemoryBroadcastChannel>>();
  class MemoryBroadcastChannel {
    onmessage: ((event: MessageEvent) => void) | null = null;

    constructor(readonly name: string) {
      let members = channels.get(name);
      if (!members) {
        members = new Set();
        channels.set(name, members);
      }
      members.add(this);
    }

    postMessage(data: unknown) {
      for (const peer of channels.get(this.name) ?? []) {
        if (peer !== this) peer.onmessage?.({ data } as MessageEvent);
      }
    }

    close() {
      channels.get(this.name)?.delete(this);
    }
  }
  Object.defineProperty(globalThis, 'BroadcastChannel', {
    value: MemoryBroadcastChannel,
    configurable: true,
    writable: true,
  });
}

if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}
