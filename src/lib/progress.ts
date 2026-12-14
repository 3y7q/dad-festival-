import { STATIONS } from '../data/stations';
import { DEFAULT_QUESTIONS } from '../data/questions';
import type { Level, Question, ResultRow, Settings, StationId, StationProgress, StudentProfile } from './types';

export const POINTS_FIRST_TRY = 10;
export const POINTS_SECOND_TRY = 5;

export const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`).toString();

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function starsFor(ratio: number): number {
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.65) return 2;
  return 1;
}

export function enabledStations(settings: Settings) {
  return STATIONS.filter((s) => settings.enabledStations[s.id]);
}

export function isUnlocked(id: StationId, profile: StudentProfile, settings: Settings): boolean {
  if (settings.openAllStations) return true;
  const list = enabledStations(settings);
  const idx = list.findIndex((s) => s.id === id);
  if (idx <= 0) return idx === 0;
  return !!profile.stations[list[idx - 1].id]?.completed;
}

export function totals(profile: StudentProfile) {
  let stars = 0;
  let correct = 0;
  let total = 0;
  let completed = 0;
  for (const p of Object.values(profile.stations)) {
    if (!p) continue;
    stars += p.stars;
    correct += p.correct;
    total += p.total;
    if (p.completed) completed++;
  }
  return { stars, correct, total, completed };
}

export function journeyComplete(profile: StudentProfile, settings: Settings) {
  return enabledStations(settings).every((s) => profile.stations[s.id]?.completed);
}

/** اختيار أسئلة عشوائية دون تكرار داخل المحاولة الواحدة */
export function pickQuestions(bank: Question[], station: StationId, level: Level, count: number): Question[] {
  const ok = (q: Question) => q.level === 0 || q.level === level;
  if (station === 'final') {
    // مزيج متوازن من كل المحطات
    const byStation = new Map<string, Question[]>();
    for (const q of shuffle(bank.filter(ok))) {
      if (!byStation.has(q.station)) byStation.set(q.station, []);
      byStation.get(q.station)!.push(q);
    }
    const out: Question[] = [];
    const lists = shuffle([...byStation.values()]);
    let round = 0;
    while (out.length < count && lists.some((l) => l.length > round)) {
      for (const l of lists) {
        if (out.length >= count) break;
        if (l[round]) out.push(l[round]);
      }
      round++;
    }
    return shuffle(out);
  }
  return shuffle(bank.filter((q) => q.station === station && ok(q))).slice(0, count);
}

export function activeBank(questions: Question[] | null): Question[] {
  return questions ?? DEFAULT_QUESTIONS;
}

/* ------------------------- الشارات ------------------------- */

export interface Badge {
  id: string;
  title: string;
  icon: string;
  desc: string;
  test: (p: StudentProfile, s: Settings) => boolean;
}

export const BADGES: Badge[] = [
  { id: 'first-step', title: 'الخطوة الأولى', icon: '👣', desc: 'أكملتِ أول محطة', test: (p) => totals(p).completed >= 1 },
  { id: 'calligrapher', title: 'الخطاطة الصغيرة', icon: '🖋️', desc: 'ثلاث نجوم في تتبع الحروف', test: (p) => (p.stations.trace?.stars ?? 0) >= 3 },
  { id: 'hunter', title: 'صائدة ماهرة', icon: '🎯', desc: 'ثلاث نجوم في صائدة الحروف', test: (p) => (p.stations.hunter?.stars ?? 0) >= 3 },
  { id: 'perfect', title: 'بلا أخطاء', icon: '💯', desc: 'أنهيتِ محطة دون أي خطأ', test: (p) => Object.values(p.stations).some((s) => s && s.total > 0 && s.correct === s.total) },
  { id: 'halfway', title: 'منتصف الطريق', icon: '🧭', desc: 'أكملتِ خمس محطات', test: (p) => totals(p).completed >= 5 },
  { id: 'stars-15', title: 'نجمة لامعة', icon: '🌟', desc: 'جمعتِ ١٥ نجمة', test: (p) => totals(p).stars >= 15 },
  { id: 'points-300', title: 'كنز النقاط', icon: '💰', desc: 'جمعتِ ٣٠٠ نقطة', test: (p) => p.points >= 300 },
  { id: 'champion', title: 'بطلة التحدي الكبير', icon: '🏆', desc: 'أنهيتِ التحدي الكبير', test: (p) => !!p.stations.final?.completed },
  { id: 'ambassador', title: 'سفيرة الضاد', icon: '👑', desc: 'أكملتِ رحلة الضاد كاملة', test: (p, s) => journeyComplete(p, s) },
];

export function recomputeBadges(p: StudentProfile, s: Settings): { profile: StudentProfile; newBadges: Badge[] } {
  const earned = BADGES.filter((b) => b.test(p, s));
  const newBadges = earned.filter((b) => !p.badges.includes(b.id));
  return { profile: { ...p, badges: earned.map((b) => b.id) }, newBadges };
}

/** دمج نتيجة محاولة جديدة مع أفضل نتيجة سابقة للمحطة */
export function applyStationResult(
  profile: StudentProfile,
  station: StationId,
  r: { correct: number; total: number; points: number; accuracy?: number },
): { profile: StudentProfile; record: StationProgress; improved: boolean } {
  const prev = profile.stations[station];
  const ratio = r.accuracy ?? (r.total ? r.correct / r.total : 0);
  const stars = starsFor(ratio);
  const score = Math.round(ratio * 100);
  const better = !prev || score > prev.bestScore || (score === prev.bestScore && r.points > prev.points);
  const record: StationProgress = better
    ? {
        completed: true,
        stars: Math.max(stars, prev?.stars ?? 0),
        bestScore: score,
        correct: r.correct,
        total: r.total,
        points: r.points,
        attempts: (prev?.attempts ?? 0) + 1,
        completedAt: new Date().toISOString(),
      }
    : { ...prev!, attempts: prev!.attempts + 1 };
  const stations = { ...profile.stations, [station]: record };
  // النقاط الكلية = مجموع أفضل نقاط كل محطة (لا تتضاعف بإعادة اللعب)
  const points = Object.values(stations).reduce((a, s) => a + (s?.points ?? 0), 0);
  return {
    profile: { ...profile, stations, points, updatedAt: new Date().toISOString() },
    record,
    improved: better,
  };
}

export function toResultRow(p: StudentProfile): ResultRow {
  const t = totals(p);
  return {
    id: p.id,
    name: p.name,
    grade: p.grade,
    level: p.level,
    points: p.points,
    stars: t.stars,
    correct: t.correct,
    total: t.total,
    completedStations: t.completed,
    badges: p.badges,
    stations: p.stations,
    finishedAt: p.finishedAt ?? null,
    updatedAt: p.updatedAt,
  };
}
