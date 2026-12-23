import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  hashPassword,
  isValidEmail,
  isValidSupabaseUrl,
  normalizeEmail,
  verifyPassword,
} from '../utils/security';

const SUPABASE_CONFIG_KEY = 'tb_supabase_config_v1';
const LOCAL_ADMIN_AUTH_KEY = 'tb_local_admin_auth_v1';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'storage' | 'none';
}

interface StoredLocalAdmin {
  email: string;
  saltHex: string;
  hashHex: string;
  updatedAt: string;
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

function readEnvSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = (import.meta.env?.VITE_SUPABASE_URL ?? '').trim();
  const anonKey = (import.meta.env?.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (url && anonKey) {
    return { url, anonKey };
  }
  return null;
}

export function getSupabaseConfig(): SupabaseConfig {
  const envCfg = readEnvSupabaseConfig();
  if (envCfg && isValidSupabaseUrl(envCfg.url)) {
    return { ...envCfg, source: 'env' };
  }

  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(SUPABASE_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { url?: string; anonKey?: string };
        const url = (parsed.url ?? '').trim();
        const anonKey = (parsed.anonKey ?? '').trim();
        if (url && anonKey && isValidSupabaseUrl(url)) {
          return { url, anonKey, source: 'storage' };
        }
      }
    } catch {
      // Ignore invalid local config
    }
  }

  return { url: '', anonKey: '', source: 'none' };
}

export function saveSupabaseConfig(url: string, anonKey: string): void {
  if (typeof window === 'undefined') return;
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = anonKey.trim();
  window.localStorage.setItem(
    SUPABASE_CONFIG_KEY,
    JSON.stringify({ url: cleanUrl, anonKey: cleanKey })
  );
  cachedClient = null;
  cachedSignature = '';
}

export function clearSupabaseConfig(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SUPABASE_CONFIG_KEY);
  cachedClient = null;
  cachedSignature = '';
}

export function isSupabaseConfigured(): boolean {
  const cfg = getSupabaseConfig();
  return Boolean(cfg.url && cfg.anonKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.url || !cfg.anonKey) {
    cachedClient = null;
    cachedSignature = '';
    return null;
  }

  const signature = `${cfg.url}::${cfg.anonKey}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  cachedSignature = signature;
  return cachedClient;
}

export interface ConnectionTestResult {
  connected: boolean;
  message: string;
}

export async function testSupabaseConnection(
  customUrl?: string,
  customAnonKey?: string
): Promise<ConnectionTestResult> {
  const url = (customUrl ?? getSupabaseConfig().url).trim().replace(/\/+$/, '');
  const anonKey = (customAnonKey ?? getSupabaseConfig().anonKey).trim();

  if (!url || !anonKey) {
    return {
      connected: false,
      message: 'Please enter both Supabase Project URL and Anon Public Key.',
    };
  }

  if (!isValidSupabaseUrl(url)) {
    return {
      connected: false,
      message: 'Project URL must start with https:// (e.g. https://xxxx.supabase.co).',
    };
  }

  try {
    const tempClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await tempClient
      .from('store_settings')
      .select('id')
      .limit(1);

    if (error) {
      if (error.message.includes('relation') && error.message.includes('does not exist')) {
        return {
          connected: false,
          message:
            'Connected to project, but tables are missing. Run the SQL Setup Script in Supabase SQL Editor.',
        };
      }
      return {
        connected: false,
        message: `Connection failed: ${error.message}`,
      };
    }

    return {
      connected: true,
      message: 'Connected to Live Supabase successfully.',
    };
  } catch (err) {
    return {
      connected: false,
      message:
        err instanceof Error
          ? `Unable to reach Supabase: ${err.message}`
          : 'Unable to reach Supabase.',
    };
  }
}

// ---------------------------------------------------------------------------
// Local Preview Mode Admin Auth (salted PBKDF2-SHA-256 hash in localStorage)
// ---------------------------------------------------------------------------

function readLocalAdmin(): StoredLocalAdmin | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_ADMIN_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLocalAdmin>;
    if (parsed.email && parsed.saltHex && parsed.hashHex) {
      return {
        email: parsed.email,
        saltHex: parsed.saltHex,
        hashHex: parsed.hashHex,
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function hasLocalAdmin(): boolean {
  return readLocalAdmin() !== null;
}

export function getLocalAdminEmail(): string {
  return readLocalAdmin()?.email ?? '';
}

export async function createLocalAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }

  try {
    const { hashHex, saltHex } = await hashPassword(password);
    const payload: StoredLocalAdmin = {
      email: cleanEmail,
      saltHex,
      hashHex,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(LOCAL_ADMIN_AUTH_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not save credentials.',
    };
  }
}

export async function verifyLocalAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const stored = readLocalAdmin();
  if (!stored) {
    return { ok: false, error: 'No admin account has been configured yet.' };
  }
  const cleanEmail = normalizeEmail(email);
  if (cleanEmail !== stored.email) {
    return { ok: false, error: 'Invalid email or password.' };
  }
  const matched = await verifyPassword(password, stored.hashHex, stored.saltHex);
  if (!matched) {
    return { ok: false, error: 'Invalid email or password.' };
  }
  return { ok: true };
}

export async function changeLocalAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const stored = readLocalAdmin();
  if (!stored) {
    return { ok: false, error: 'No local admin account exists yet.' };
  }
  const valid = await verifyPassword(currentPassword, stored.hashHex, stored.saltHex);
  if (!valid) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  if (newPassword.length < 8) {
    return { ok: false, error: 'New password must be at least 8 characters long.' };
  }
  const { hashHex, saltHex } = await hashPassword(newPassword);
  const payload: StoredLocalAdmin = {
    email: stored.email,
    saltHex,
    hashHex,
    updatedAt: new Date().toISOString(),
  };
  window.localStorage.setItem(LOCAL_ADMIN_AUTH_KEY, JSON.stringify(payload));
  return { ok: true };
}
