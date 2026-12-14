import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadConfig, loadLocalConfig, saveConfig as persistConfig, submitResult } from './backend';
import { activeBank, toResultRow, uid } from './progress';
import { configureSound } from './sound';
import type { AppConfig, Level, Question, StudentProfile } from './types';

const PROFILES = 'dad:profiles';
const CURRENT = 'dad:current';

function readProfiles(): Record<string, StudentProfile> {
  try {
    return JSON.parse(localStorage.getItem(PROFILES) || '{}');
  } catch {
    return {};
  }
}
function writeProfiles(p: Record<string, StudentProfile>) {
  localStorage.setItem(PROFILES, JSON.stringify(p));
}

interface Store {
  config: AppConfig;
  bank: Question[];
  ready: boolean;
  saveConfig: (c: AppConfig) => Promise<void>;
  reloadConfig: () => Promise<void>;
  profile: StudentProfile | null;
  profiles: StudentProfile[];
  startJourney: (name: string, grade: number, level: Level) => StudentProfile;
  resumeProfile: (id: string) => void;
  updateProfile: (p: StudentProfile) => void;
  signOutStudent: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AppConfig>(() => loadLocalConfig());
  const [ready, setReady] = useState(false);
  const [profilesMap, setProfilesMap] = useState<Record<string, StudentProfile>>(() => readProfiles());
  const [currentId, setCurrentId] = useState<string | null>(() => localStorage.getItem(CURRENT));
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  );

  const reloadConfig = useCallback(async () => {
    setConfig(await loadConfig());
  }, []);

  useEffect(() => {
    reloadConfig().finally(() => setReady(true));
  }, [reloadConfig]);

  useEffect(() => {
    configureSound({ sfx: config.settings.sfx, speech: config.settings.speech });
  }, [config.settings.sfx, config.settings.speech]);

  // عند إعادة ضبط المسابقة (تغيّر roundId) تُصفَّر ملفات الطالبات القديمة على هذا الجهاز
  useEffect(() => {
    if (!ready) return;
    const round = config.settings.roundId;
    const stale = Object.values(profilesMap).filter((p) => p.roundId !== round);
    if (stale.length) {
      const next = { ...profilesMap };
      stale.forEach((p) => delete next[p.id]);
      writeProfiles(next);
      setProfilesMap(next);
      if (currentId && !next[currentId]) {
        localStorage.removeItem(CURRENT);
        setCurrentId(null);
      }
    }
  }, [ready, config.settings.roundId, profilesMap, currentId]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('dad:theme', theme);
  }, [theme]);

  const saveConfig = useCallback(async (c: AppConfig) => {
    await persistConfig(c);
    setConfig({ ...c, updatedAt: new Date().toISOString() });
  }, []);

  const updateProfile = useCallback((p: StudentProfile) => {
    setProfilesMap((prev) => {
      const next = { ...prev, [p.id]: p };
      writeProfiles(next);
      return next;
    });
    void submitResult(toResultRow(p));
  }, []);

  const startJourney = useCallback(
    (name: string, grade: number, level: Level) => {
      const clean = name.trim().replace(/\s+/g, ' ');
      const existing = Object.values(readProfiles()).find(
        (p) => p.name === clean && p.grade === grade && p.roundId === config.settings.roundId,
      );
      const now = new Date().toISOString();
      const profile: StudentProfile = existing
        ? { ...existing, level }
        : {
            id: uid(),
            roundId: config.settings.roundId,
            name: clean,
            grade,
            level,
            points: 0,
            stations: {},
            badges: [],
            createdAt: now,
            updatedAt: now,
          };
      updateProfile(profile);
      localStorage.setItem(CURRENT, profile.id);
      setCurrentId(profile.id);
      return profile;
    },
    [config.settings.roundId, updateProfile],
  );

  const resumeProfile = useCallback((id: string) => {
    localStorage.setItem(CURRENT, id);
    setCurrentId(id);
  }, []);

  const signOutStudent = useCallback(() => {
    localStorage.removeItem(CURRENT);
    setCurrentId(null);
  }, []);

  const value = useMemo<Store>(
    () => ({
      config,
      bank: activeBank(config.questions),
      ready,
      saveConfig,
      reloadConfig,
      profile: currentId ? profilesMap[currentId] ?? null : null,
      profiles: Object.values(profilesMap).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      startJourney,
      resumeProfile,
      updateProfile,
      signOutStudent,
      theme,
      toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    }),
    [config, ready, saveConfig, reloadConfig, currentId, profilesMap, startJourney, resumeProfile, updateProfile, signOutStudent, theme],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}
