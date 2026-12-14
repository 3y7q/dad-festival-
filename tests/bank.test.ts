import { describe, expect, it } from 'vitest';
import { DEFAULT_QUESTIONS, TRACE_SETS } from '../src/data/questions';
import { DEFAULT_SETTINGS } from '../src/data/stations';
import { applyStationResult, isUnlocked, pickQuestions, starsFor } from '../src/lib/progress';
import { validate } from '../src/teacher/QuestionsTab';
import type { StudentProfile } from '../src/lib/types';

describe('بنك الأسئلة', () => {
  it('كل الأسئلة صالحة ومعرّفاتها فريدة', () => {
    for (const q of DEFAULT_QUESTIONS) expect(validate(q), q.id).toBeNull();
    expect(new Set(DEFAULT_QUESTIONS.map((q) => q.id)).size).toBe(DEFAULT_QUESTIONS.length);
  });
  it('الكلمة الخاطئة في أسئلة الإملاء ليست هي التصحيح', () => {
    for (const q of DEFAULT_QUESTIONS)
      if (q.type === 'spot') expect(q.sentence.split(/\s+/)[q.wrongIndex]).not.toBe(q.choices[q.answer]);
  });
  it('يكفي كل محطة ٦ أسئلة على الأقل لكل مستوى', () => {
    for (const st of ['hunter', 'order', 'number', 'meaning', 'sentence', 'spelling', 'lam', 'treasures'] as const)
      for (const lvl of [1, 2] as const) expect(pickQuestions(DEFAULT_QUESTIONS, st, lvl, 99).length, `${st}/${lvl}`).toBeGreaterThanOrEqual(6);
    expect(TRACE_SETS[1].length).toBeGreaterThanOrEqual(8);
  });
  it('لا تكرار داخل المحاولة، والتحدي الكبير يمزج المحطات', () => {
    const f = pickQuestions(DEFAULT_QUESTIONS, 'final', 2, 10);
    expect(new Set(f.map((q) => q.id)).size).toBe(10);
    expect(new Set(f.map((q) => q.station)).size).toBeGreaterThanOrEqual(6);
  });
});

describe('التقدم', () => {
  const p: StudentProfile = { id: 'x', roundId: 'r1', name: 'س', grade: 1, level: 1, points: 0, stations: {}, badges: [], createdAt: '', updatedAt: '' };
  it('فتح المحطات بالترتيب', () => {
    expect(isUnlocked('trace', p, DEFAULT_SETTINGS)).toBe(true);
    expect(isUnlocked('hunter', p, DEFAULT_SETTINGS)).toBe(false);
    const p2 = applyStationResult(p, 'trace', { correct: 4, total: 4, points: 40 }).profile;
    expect(isUnlocked('hunter', p2, DEFAULT_SETTINGS)).toBe(true);
  });
  it('تُحفظ أفضل نتيجة ولا تتضاعف النقاط بالإعادة', () => {
    let q = applyStationResult(p, 'hunter', { correct: 6, total: 6, points: 60 }).profile;
    q = applyStationResult(q, 'hunter', { correct: 2, total: 6, points: 20 }).profile;
    expect(q.points).toBe(60);
    expect(q.stations.hunter?.stars).toBe(3);
    expect(q.stations.hunter?.attempts).toBe(2);
    expect(starsFor(0.5)).toBe(1);
  });
});
