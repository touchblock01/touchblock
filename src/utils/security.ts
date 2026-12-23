const SAFE_DATA_IMAGE_REGEX = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;
const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates that an image URL is safe to render in <img src>.
 * Blocks javascript:, vbscript:, data:text/html, and SVG data URLs.
 */
export function isSafeImageUrl(raw: string): boolean {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  if (SAFE_DATA_IMAGE_REGEX.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeImageUrl(raw: string, fallback = ''): string {
  return isSafeImageUrl(raw) ? raw.trim() : fallback;
}

export function isValidSupabaseUrl(raw: string): boolean {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.length > 3;
  } catch {
    return false;
  }
}

export interface FileValidationResult {
  ok: boolean;
  error?: string;
}

export function validateImageFile(file: { type: string; size: number }): FileValidationResult {
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.type.toLowerCase())) {
    return {
      ok: false,
      error: 'Please choose a JPG, PNG, WebP, or GIF image file.',
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: 'The selected file appears to be empty.' };
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return { ok: false, error: 'Image must be 5 MB or smaller.' };
  }
  return { ok: true };
}

export function isAdminRoute(pathname: string, hash: string): boolean {
  const cleanPath = (pathname || '').replace(/\/+$/, '').toLowerCase();
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return true;
  }
  const cleanHash = (hash || '').replace(/\/+$/, '').toLowerCase();
  return cleanHash === '#/admin' || cleanHash.startsWith('#/admin/');
}

export function formatWhiteLabelCopyright(footerText: string, storeName: string): string {
  const trimmed = (footerText ?? '').trim();
  if (trimmed) return trimmed;
  const year = new Date().getFullYear();
  return `© ${year} ${storeName.trim() || 'Store'}. All rights reserved.`;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

const PBKDF2_ITERATIONS = 100_000;

export async function hashPassword(
  password: string,
  saltHex?: string
): Promise<{ hashHex: string; saltHex: string }> {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) {
    throw new Error('Secure Web Crypto API is not available in this browser.');
  }

  const salt = saltHex
    ? hexToBytes(saltHex)
    : cryptoObj.getRandomValues(new Uint8Array(16));
  const resolvedSaltHex = saltHex ?? bytesToHex(salt);
  const encoder = new TextEncoder();

  const keyMaterial = await cryptoObj.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const bits = await cryptoObj.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return {
    hashHex: bytesToHex(new Uint8Array(bits)),
    saltHex: resolvedSaltHex,
  };
}

export async function verifyPassword(
  password: string,
  storedHashHex: string,
  saltHex: string
): Promise<boolean> {
  if (!password || !storedHashHex || !saltHex) return false;
  const { hashHex } = await hashPassword(password, saltHex);
  return constantTimeEqualHex(hashHex, storedHashHex);
}

export function normalizeEmail(email: string): string {
  return (email ?? '').trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}
