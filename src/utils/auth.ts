import { DIRECTORY_TEACHERS } from '../data/directory';
import { TeacherAccount, TeacherSession } from '../types/libreta';

const TEACHERS_KEY = 'libreta_escolar_teachers_v1';
const PBKDF2_ITERATIONS = 100_000;
const HASH_BITS = 256;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function normalizeFullName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toUpperCase();
}

export function validateLoginInput(username: string, password: string): string | null {
  if (!normalizeUsername(username)) {
    return 'Ingrese su usuario.';
  }
  if (!password) {
    return 'Ingrese su contraseña.';
  }
  return null;
}

export function generateSaltHex(): string {
  const salt = new Uint8Array(16);
  globalThis.crypto.getRandomValues(salt);
  return bytesToHex(salt);
}

export async function hashPassword(password: string, saltHex: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error(
      'El inicio de sesión requiere una conexión segura (HTTPS) o localhost.'
    );
  }
  const enc = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(saltHex);
  const saltBuffer = new ArrayBuffer(saltBytes.byteLength);
  new Uint8Array(saltBuffer).set(saltBytes);
  const derived = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    HASH_BITS
  );
  return bytesToHex(new Uint8Array(derived));
}

export async function verifyPassword(
  password: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  if (!saltHex || !expectedHashHex) return false;
  const computed = await hashPassword(password, saltHex);
  return constantTimeEqualHex(computed, expectedHashHex);
}

export function loadTeachers(): TeacherAccount[] {
  const byUsername = new Map<string, TeacherAccount>();

  // First load any previously stored local accounts
  try {
    const raw = localStorage.getItem(TEACHERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (
            item &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.username === 'string' &&
            typeof item.fullName === 'string' &&
            typeof item.passwordHash === 'string' &&
            typeof item.salt === 'string'
          ) {
            byUsername.set(normalizeUsername(item.username), item as TeacherAccount);
          }
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }

  // Configured directory accounts take precedence
  for (const teacher of DIRECTORY_TEACHERS) {
    byUsername.set(normalizeUsername(teacher.username), teacher);
  }

  return Array.from(byUsername.values());
}

export async function authenticateTeacher(
  username: string,
  password: string
): Promise<{ ok: true; session: TeacherSession } | { ok: false; error: string }> {
  const validationError = validateLoginInput(username, password);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const normalizedUser = normalizeUsername(username);
  const accounts = loadTeachers();
  const account = accounts.find(
    (t) => normalizeUsername(t.username) === normalizedUser
  );

  if (!account) {
    return { ok: false, error: 'Usuario o contraseña incorrectos.' };
  }

  const matches = await verifyPassword(password, account.salt, account.passwordHash);
  if (!matches) {
    return { ok: false, error: 'Usuario o contraseña incorrectos.' };
  }

  return {
    ok: true,
    session: {
      id: account.id,
      username: account.username,
      fullName: account.fullName,
    },
  };
}
