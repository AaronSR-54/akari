export type Bytes = Uint8Array<ArrayBuffer>;

const BASE32_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const BASE64_CHUNK = 0x8000;

/** Bytes aleatorios del generador criptográfico del navegador. */
export function randomBytes(length: number): Bytes {
  const bytes = new Uint8Array(length);
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('Este navegador no ofrece criptografía segura');
  }
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

export function utf8(value: string): Bytes {
  return new TextEncoder().encode(value);
}

export function fromUtf8(value: Uint8Array<ArrayBufferLike>): string {
  return new TextDecoder().decode(value);
}

export function bytesToBase64(bytes: Uint8Array<ArrayBufferLike>): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += BASE64_CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(index, index + BASE64_CHUNK));
  }
  return btoa(binary);
}

export function base64ToBytes(value: string): Bytes {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** Base32 de Crockford, sin caracteres ambiguos (I, L, O, U). */
export function bytesToBase32(bytes: Uint8Array<ArrayBufferLike>): string {
  let output = '';
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += BASE32_ALPHABET[(buffer >>> bits) & 0x1f];
    }
    buffer &= (1 << bits) - 1;
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(buffer << (5 - bits)) & 0x1f];
  }
  return output;
}

export function base32ToBytes(value: string): Bytes {
  const normalized = normalizeBase32(value);
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const character of normalized) {
    const index = BASE32_ALPHABET.indexOf(character);
    if (index === -1) throw new Error('La clave de recuperación no es válida');
    buffer = (buffer << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 0xff);
    }
    buffer &= (1 << bits) - 1;
  }
  return new Uint8Array(bytes);
}

export function normalizeBase32(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/U/g, 'V');
}

/** Agrupa la clave de recuperación en bloques de cuatro para copiarla. */
export function formatRecoveryKey(value: string): string {
  const normalized = normalizeBase32(value);
  return normalized.match(/.{1,4}/g)?.join('-') ?? normalized;
}
