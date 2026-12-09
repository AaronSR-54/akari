import type { ContactInvitation } from './types.js';

const CODE_DIGITS = 8;
const CODE_PATTERN = /^\d{4}-\d{4}$/;
const TOKEN_PREFIX = 'AK1-';
const URL_PREFIX = 'akari://contact';
const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function base64UrlEncode(bytes: Uint8Array): string {
  let output = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index]!;
    const second = bytes[index + 1];
    const third = bytes[index + 2];
    const triplet = (first << 16) | ((second ?? 0) << 8) | (third ?? 0);
    output += BASE64URL[(triplet >> 18) & 63]!;
    output += BASE64URL[(triplet >> 12) & 63]!;
    if (second !== undefined) output += BASE64URL[(triplet >> 6) & 63]!;
    if (third !== undefined) output += BASE64URL[triplet & 63]!;
  }
  return output;
}

function base64UrlDecode(value: string): Uint8Array | null {
  const clean = value.replace(/=+$/, '');
  if (!clean || !/^[A-Za-z0-9_-]+$/.test(clean) || clean.length % 4 === 1) return null;
  const bytes: number[] = [];
  for (let index = 0; index < clean.length; index += 4) {
    const first = BASE64URL.indexOf(clean[index]!);
    const second = BASE64URL.indexOf(clean[index + 1]!);
    const third = clean[index + 2] ? BASE64URL.indexOf(clean[index + 2]!) : 0;
    const fourth = clean[index + 3] ? BASE64URL.indexOf(clean[index + 3]!) : 0;
    if (first < 0 || second < 0 || third < 0 || fourth < 0) return null;
    bytes.push((first << 2) | (second >> 4));
    if (clean[index + 2]) bytes.push(((second & 15) << 4) | (third >> 2));
    if (clean[index + 3]) bytes.push(((third & 3) << 6) | fourth);
  }
  return Uint8Array.from(bytes);
}

function randomBytes(bytes: Uint8Array): Uint8Array {
  const cryptoObject = globalThis.crypto;
  if (cryptoObject && typeof cryptoObject.getRandomValues === 'function') {
    return cryptoObject.getRandomValues(bytes);
  }
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

export function normalizeContactCode(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === CODE_DIGITS) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return value.trim().toUpperCase();
}

export function isContactCode(value: string): boolean {
  return CODE_PATTERN.test(normalizeContactCode(value));
}

/** Genera un código numérico de 8 dígitos (`1234-5678`). */
export function generateContactCode(getRandomValues = randomBytes): string {
  const bytes = getRandomValues(new Uint8Array(CODE_DIGITS));
  let raw = '';
  for (const byte of bytes) raw += String(byte % 10);
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

function parseName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.trim();
  return name.length > 0 && name.length <= 40 ? name : null;
}

/**
 * Convierte la invitación en un texto corto que cabe en un QR y se puede
 * pegar a mano. No contiene secretos: solo el nombre visible y el código.
 */
export function createContactInviteToken(invitation: ContactInvitation): string {
  const name = parseName(invitation.name) ?? 'Contacto';
  const code = normalizeContactCode(invitation.code);
  const payload = JSON.stringify({ n: name, c: code });
  return `${TOKEN_PREFIX}${base64UrlEncode(new TextEncoder().encode(payload))}`;
}

/** Acepta tanto el token `AK1-…` como la URL `akari://contact?…`. */
export function parseContactInvite(input: string): ContactInvitation | null {
  const value = input.trim();
  if (!value) return null;

  if (value.startsWith(URL_PREFIX)) {
    try {
      const url = new URL(value);
      const name = parseName(url.searchParams.get('name'));
      const code = normalizeContactCode(url.searchParams.get('code') ?? '');
      return name && isContactCode(code) ? { name, code } : null;
    } catch {
      return null;
    }
  }

  const compact = value.replace(/\s+/g, '');
  const token = compact.startsWith(TOKEN_PREFIX)
    ? compact.slice(TOKEN_PREFIX.length)
    : compact;
  const bytes = base64UrlDecode(token);
  if (!bytes) return null;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { n?: unknown; c?: unknown };
    const name = parseName(parsed.n);
    const code = normalizeContactCode(typeof parsed.c === 'string' ? parsed.c : '');
    return name && isContactCode(code) ? { name, code } : null;
  } catch {
    return null;
  }
}
