import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_SETTINGS } from '../data/stations';
import type { AppConfig, ResultRow, Settings } from './types';

/* ---------------------------------------------------------------
 * طبقة البيانات: تعمل محليًا (LocalStorage) افتراضيًا،
 * وتنتقل تلقائيًا إلى Supabase عند ضبط متغيرات البيئة.
 * ------------------------------------------------------------- */

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = URL && KEY ? createClient(URL, KEY) : null;
export const isCloud = !!supabase;

const K = {
  config: 'dad:config',
  results: 'dad:results',
  roster: 'dad:roster',
  pass: 'dad:teacher-pass',
};

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeJSON(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function mergeSettings(s?: Partial<Settings> | null): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...(s ?? {}),
    enabledStations: { ...DEFAULT_SETTINGS.enabledStations, ...(s?.enabledStations ?? {}) },
  };
}

export function defaultConfig(): AppConfig {
  return { settings: mergeSettings(), questions: null, updatedAt: new Date(0).toISOString() };
}

function normalize(c: Partial<AppConfig> | null | undefined): AppConfig {
  return {
    settings: mergeSettings(c?.settings),
    questions: Array.isArray(c?.questions) ? c!.questions : null,
    updatedAt: c?.updatedAt ?? new Date(0).toISOString(),
  };
}

/* ------------------------- الإعدادات ------------------------- */

export function loadLocalConfig(): AppConfig {
  return normalize(readJSON<Partial<AppConfig> | null>(K.config, null));
}

export async function loadConfig(): Promise<AppConfig> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('app_config').select('data').eq('id', 1).maybeSingle();
      if (error) throw error;
      if (data?.data) {
        const cfg = normalize(data.data as Partial<AppConfig>);
        writeJSON(K.config, cfg); // نسخة احتياطية للعمل دون اتصال
        return cfg;
      }
    } catch (e) {
      console.warn('تعذر تحميل الإعدادات من السحابة، سيُستخدم آخر نسخة محلية', e);
    }
  }
  return loadLocalConfig();
}

export async function saveConfig(cfg: AppConfig): Promise<void> {
  const next = { ...cfg, updatedAt: new Date().toISOString() };
  writeJSON(K.config, next);
  if (supabase) {
    const { error } = await supabase.from('app_config').upsert({ id: 1, data: next, updated_at: next.updatedAt });
    if (error) throw new Error('تعذر الحفظ في قاعدة البيانات: ' + error.message);
  }
}

/* ------------------------- النتائج ------------------------- */

export async function submitResult(row: ResultRow): Promise<void> {
  const all = readJSON<Record<string, ResultRow>>(K.results, {});
  all[row.id] = row;
  writeJSON(K.results, all);
  if (supabase) {
    // دالة submit_result في قاعدة البيانات تتيح للطالبة إدراج/تحديث سجلها فقط بمعرّفه السري
    const { error } = await supabase.rpc('submit_result', { payload: row });
    if (error) console.warn('تعذرت مزامنة النتيجة، ستبقى محفوظة على الجهاز', error.message);
  }
}

export async function fetchResults(): Promise<ResultRow[]> {
  if (supabase) {
    const { data, error } = await supabase.from('results').select('data').order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r: { data: ResultRow }) => r.data);
  }
  return Object.values(readJSON<Record<string, ResultRow>>(K.results, {}));
}

export async function deleteResult(id: string): Promise<void> {
  const all = readJSON<Record<string, ResultRow>>(K.results, {});
  delete all[id];
  writeJSON(K.results, all);
  if (supabase) {
    const { error } = await supabase.from('results').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }
}

export async function clearResults(): Promise<void> {
  writeJSON(K.results, {});
  if (supabase) {
    const { error } = await supabase.from('results').delete().neq('id', '');
    if (error) throw new Error(error.message);
  }
}

/* ------------------------- قائمة الطالبات (خاصة بالمعلمة) ------------------------- */

export interface RosterEntry {
  name: string;
  grade: number;
}

export async function getRoster(): Promise<RosterEntry[]> {
  if (supabase) {
    const { data, error } = await supabase.from('roster').select('name, grade').order('grade');
    if (error) throw new Error(error.message);
    return (data ?? []) as RosterEntry[];
  }
  return readJSON<RosterEntry[]>(K.roster, []);
}

export async function saveRoster(list: RosterEntry[]): Promise<void> {
  writeJSON(K.roster, list);
  if (supabase) {
    const del = await supabase.from('roster').delete().gte('grade', 0);
    if (del.error) throw new Error(del.error.message);
    if (list.length) {
      const { error } = await supabase.from('roster').insert(list);
      if (error) throw new Error(error.message);
    }
  }
}

/* ------------------------- مصادقة المعلمة ------------------------- */

import { DEFAULT_TEACHER_PASS } from './teacherPass';

const SESSION = 'dad:teacher-session';

async function pbkdf2(password: string, saltB64: string): Promise<string> {
  const enc = new TextEncoder();
  const salt = Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 150_000, hash: 'SHA-256' }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

export const teacherAuth = {
  /** في الوضع المحلي: هل عُيّنت كلمة مرور بعد؟ */
  hasLocalPassword(): boolean {
    return true; // توجد دائمًا كلمة مرور افتراضية مضمّنة، فلا يستطيع أحد تعيينها أولًا
  },
  async setLocalPassword(password: string) {
    const salt = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
    writeJSON(K.pass, { salt, hash: await pbkdf2(password, salt) });
    sessionStorage.setItem(SESSION, '1');
  },
  async signIn(emailOrNothing: string, password: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email: emailOrNothing.trim(), password });
      if (error) throw new Error('بيانات الدخول غير صحيحة');
      const ok = await supabase.rpc('is_admin');
      if (ok.error || ok.data !== true) {
        await supabase.auth.signOut();
        throw new Error('هذا الحساب ليس من حسابات المعلمات المصرّح لها');
      }
      return;
    }
    const stored = readJSON<{ salt: string; hash: string } | null>(K.pass, null) ?? DEFAULT_TEACHER_PASS;
    if ((await pbkdf2(password, stored.salt)) !== stored.hash) throw new Error('كلمة المرور غير صحيحة');
    sessionStorage.setItem(SESSION, '1');
  },
  async isSignedIn(): Promise<boolean> {
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return false;
      const ok = await supabase.rpc('is_admin');
      return ok.data === true;
    }
    return sessionStorage.getItem(SESSION) === '1';
  },
  async signOut() {
    sessionStorage.removeItem(SESSION);
    if (supabase) await supabase.auth.signOut();
  },
  async changeLocalPassword(oldPass: string, newPass: string) {
    await this.signIn('', oldPass);
    await this.setLocalPassword(newPass);
  },
};

export function resetLocalEverything() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith('dad:') && k !== K.pass && k !== 'dad:theme' && k !== K.config && k !== K.roster)
    .forEach((k) => localStorage.removeItem(k));
}
