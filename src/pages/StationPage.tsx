import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Mascot } from '../art/Mascot';
import { Modal, Page, ProgressBar, Stars, celebrate } from '../components/ui';
import { STATIONS } from '../data/stations';
import { OrderLetters, OrderWords } from '../games/Arrange';
import { Classify, Match, Spot } from '../games/Match';
import { Mcq } from '../games/Mcq';
import { TraceGame } from '../games/Trace';
import {
  applyStationResult,
  enabledStations,
  isUnlocked,
  journeyComplete,
  pickQuestions,
  POINTS_FIRST_TRY,
  POINTS_SECOND_TRY,
  recomputeBadges,
  type Badge,
} from '../lib/progress';
import { sfx } from '../lib/sound';
import { useStore } from '../lib/store';
import type { Question, StationId, StationProgress } from '../lib/types';

const PRAISE = ['أحسنتِ يا بطلة الضاد! 🌟', 'رائع! أنتِ مبدعة ✨', 'لغتكِ جميلة وإجابتكِ أجمل 💚', 'ممتاز! استمري يا نجمة 🌸', 'إجابة ذهبية! 🏅'];
const ENCOURAGE = ['حاولي مرة أخرى، أنتِ قادرة على النجاح 💪', 'اقتربتِ كثيرًا! فكّري مرة أخرى 🌱', 'لا بأس، المحاولة طريق النجاح 🌷'];
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];

type Status = 'play' | 'correct' | 'retry' | 'revealed';

function QuestionView({ q, onAnswer, locked, reveal }: { q: Question; onAnswer: (ok: boolean, final?: boolean) => void; locked: boolean; reveal: boolean }) {
  switch (q.type) {
    case 'mcq':
      return <Mcq q={q} onAnswer={onAnswer} locked={locked} reveal={reveal} />;
    case 'order-letters':
      return <OrderLetters q={q} onAnswer={onAnswer} locked={locked} reveal={reveal} />;
    case 'order-words':
      return <OrderWords q={q} onAnswer={onAnswer} locked={locked} reveal={reveal} />;
    case 'match':
      return <Match q={q} onAnswer={onAnswer} locked={locked} reveal={reveal} />;
    case 'classify':
      return <Classify q={q} onAnswer={onAnswer} locked={locked} reveal={reveal} />;
    case 'spot':
      return <Spot q={q} onAnswer={onAnswer} locked={locked} reveal={reveal} />;
  }
}

function QuizRunner({ questions, onFinish }: { questions: Question[]; onFinish: (r: { correct: number; total: number; points: number }) => void }) {
  const [i, setI] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<Status>('play');
  const [msg, setMsg] = useState('');
  const [score, setScore] = useState({ correct: 0, points: 0 });
  const [gained, setGained] = useState(0);
  const q = questions[i];
  const timer = useRef<number>();

  useEffect(() => () => clearTimeout(timer.current), []);

  const answer = (ok: boolean, final = false) => {
    if (status === 'correct' || status === 'revealed') return;
    if (ok) {
      const pts = attempt === 0 ? POINTS_FIRST_TRY : POINTS_SECOND_TRY;
      sfx.correct();
      setGained(pts);
      setScore((s) => ({ correct: s.correct + 1, points: s.points + pts }));
      setMsg(pick(PRAISE));
      setStatus('correct');
    } else if (final) {
      // نشاط أُنجز كاملًا مع أخطاء: نُكمل بلا عقاب
      sfx.star();
      setScore((s) => ({ ...s, points: s.points + POINTS_SECOND_TRY }));
      setGained(POINTS_SECOND_TRY);
      setMsg('أكملتِ النشاط! انتبهي أكثر في المرة القادمة 🌷');
      setStatus('revealed');
    } else if (attempt === 0) {
      sfx.wrong();
      setMsg(pick(ENCOURAGE));
      setStatus('retry');
      timer.current = window.setTimeout(() => {
        setAttempt(1);
        setStatus('play');
      }, 1300);
    } else {
      sfx.wrong();
      setMsg('لا بأس يا بطلة! هذه هي الإجابة الصحيحة، تعلّمناها معًا 💚');
      setStatus('revealed');
    }
  };

  const next = () => {
    clearTimeout(timer.current);
    sfx.click();
    if (i + 1 >= questions.length) {
      onFinish({ correct: score.correct, total: questions.length, points: score.points });
      return;
    }
    setI(i + 1);
    setAttempt(0);
    setStatus('play');
    setMsg('');
    setGained(0);
  };

  const done = status === 'correct' || status === 'revealed';
  const k = q.type === 'mcq' ? q.id : `${q.id}-${attempt}`;

  return (
    <div>
      <div className="mb-5 flex items-center gap-3">
        <span className="chip whitespace-nowrap">سؤال {i + 1} / {questions.length}</span>
        <ProgressBar value={(i + (done ? 1 : 0)) / questions.length} />
        <span className="chip whitespace-nowrap">⭐ {score.points}</span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={q.id} initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.3 }}>
          <QuestionView key={k} q={q} onAnswer={answer} locked={status !== 'play'} reveal={status === 'revealed'} />
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 min-h-[96px]">
        <AnimatePresence>
          {status !== 'play' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-3xl p-4 ${
                status === 'correct' ? 'bg-emerald-500/15' : status === 'retry' ? 'bg-gold-300/25' : 'bg-teal-500/15'
              }`}
              role="status"
            >
              <div className="flex items-center gap-3">
                <Mascot size={64} mood={status === 'correct' ? 'cheer' : 'think'} />
                <div>
                  <p className="font-display text-lg font-extrabold text-emerald-800 dark:text-gold-200">{msg}</p>
                  {status === 'correct' && <p className="text-sm font-bold text-gold-700 dark:text-gold-300">+{gained} نقطة</p>}
                  {(status === 'retry' || status === 'revealed') && q.hint && (
                    <p className="text-sm font-bold text-teal-700 dark:text-teal-300">💡 {q.hint}</p>
                  )}
                </div>
              </div>
              {done && (
                <motion.button initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="btn-gold" onClick={next} autoFocus>
                  {i + 1 >= questions.length ? 'عرض النتيجة 🏁' : 'التالي ←'}
                </motion.button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function StationPage() {
  const { id } = useParams<{ id: StationId }>();
  const { profile, config, bank, updateProfile } = useStore();
  const nav = useNavigate();
  const s = config.settings;
  const meta = STATIONS.find((st) => st.id === id);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<{ record: StationProgress; correct: number; total: number; points: number; newBadges: Badge[]; finished: boolean } | null>(null);

  const questions = useMemo(
    () => (meta && profile && meta.id !== 'trace' ? pickQuestions(bank, meta.id, profile.level, meta.id === 'final' ? s.finalQuestions : s.questionsPerStation) : []),
    // سحب أسئلة جديدة عند كل محاولة
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [meta?.id, profile?.level, bank, s.questionsPerStation, s.finalQuestions, round],
  );

  if (!profile) return <Navigate to="/" replace />;
  if (!meta || !s.enabledStations[meta.id] || !isUnlocked(meta.id, profile, s)) return <Navigate to="/map" replace />;

  const list = enabledStations(s);
  const nextStation = list[list.findIndex((x) => x.id === meta.id) + 1];

  const finish = (r: { correct: number; total: number; points: number; accuracy?: number }) => {
    const applied = applyStationResult(profile, meta.id, r);
    let p = applied.profile;
    const wasFinished = !!p.finishedAt;
    if (!wasFinished && journeyComplete(p, s)) p = { ...p, finishedAt: new Date().toISOString() };
    const b = recomputeBadges(p, s);
    updateProfile(b.profile);
    sfx.win();
    celebrate(true);
    setResult({ record: applied.record, ...r, newBadges: b.newBadges, finished: !wasFinished && !!p.finishedAt });
  };

  const retry = () => {
    setResult(null);
    setRound((n) => n + 1);
  };

  return (
    <Page className="pt-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to="/map" className="btn-ghost py-2 text-sm">→ الخريطة</Link>
        <div className="text-left">
          <p className="text-xs font-bold text-emerald-700/70 dark:text-emerald-200/70">المحطة {list.findIndex((x) => x.id === meta.id) + 1} · {meta.subtitle}</p>
          <h1 className="font-display text-2xl font-extrabold text-emerald-800 dark:text-gold-200">{meta.icon} {meta.title}</h1>
        </div>
      </div>

      <section className="card relative overflow-clip p-5 sm:p-8">
        <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full opacity-10" style={{ background: meta.color }} />
        {!result ? (
          meta.id === 'trace' ? (
            <TraceGame key={round} level={profile.level} count={s.traceLetters} onFinish={finish} />
          ) : questions.length === 0 ? (
            <div className="py-10 text-center">
              <Mascot size={110} mood="think" className="mx-auto" />
              <p className="mt-3 font-display text-lg font-bold">لا توجد أسئلة لهذه المحطة في مستواكِ حاليًا. أخبري معلمتكِ 🌷</p>
              <button className="btn-primary mt-4" onClick={() => finish({ correct: 0, total: 0, points: 0, accuracy: 1 })}>متابعة الرحلة</button>
            </div>
          ) : (
            <QuizRunner key={round} questions={questions} onFinish={finish} />
          )
        ) : (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="py-4 text-center">
            <Mascot size={140} mood="cheer" className="mx-auto" />
            <h2 className="mt-2 font-display text-3xl font-extrabold text-emerald-800 dark:text-gold-200">
              {meta.id === 'final' ? 'مبارك! أصبحتِ سفيرة اللغة العربية 👑' : 'أكملتِ المحطة! 🎉'}
            </h2>
            <div className="mt-4 flex justify-center">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: 'spring' }}>
                <Stars n={result.record.stars} size={52} />
              </motion.div>
            </div>
            <div className="mx-auto mt-5 grid max-w-md grid-cols-3 gap-3">
              <div className="rounded-2xl bg-gold-100 p-3 dark:bg-gold-900/40">
                <div className="font-display text-2xl font-extrabold">{result.points}</div>
                <div className="text-xs font-bold">نقطة</div>
              </div>
              <div className="rounded-2xl bg-emerald-100 p-3 dark:bg-emerald-800">
                <div className="font-display text-2xl font-extrabold">{result.correct}/{result.total}</div>
                <div className="text-xs font-bold">إجابات صحيحة</div>
              </div>
              <div className="rounded-2xl bg-teal-300/20 p-3">
                <div className="font-display text-2xl font-extrabold">{profile.points}</div>
                <div className="text-xs font-bold">مجموع نقاطكِ</div>
              </div>
            </div>
            {result.record.stars < 3 && <p className="mt-4 font-bold text-emerald-700 dark:text-emerald-200">يمكنكِ إعادة المحطة لجمع نجوم أكثر ⭐ (تُحفظ أفضل نتيجة)</p>}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button className="btn-ghost" onClick={retry}>🔁 إعادة المحطة</button>
              <Link to="/map" className="btn-primary">🗺️ العودة للخريطة</Link>
              {nextStation && (
                <button className="btn-gold" onClick={() => nav(`/station/${nextStation.id}`)}>المحطة التالية: {nextStation.title} ←</button>
              )}
              {journeyComplete(profile, s) && <Link to="/certificate" className="btn-gold">📜 شهادتي</Link>}
            </div>
          </motion.div>
        )}
      </section>

      <Modal open={!!result && (result.newBadges.length > 0 || result.finished)} onClose={() => setResult((r) => (r ? { ...r, newBadges: [], finished: false } : r))}>
        <div className="text-center">
          <h3 className="font-display text-2xl font-extrabold text-emerald-800 dark:text-gold-200">{result?.finished ? '👑 مبارك! أصبحتِ سفيرة اللغة العربية' : 'شارة جديدة! 🏅'}</h3>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {result?.newBadges.map((b) => (
              <motion.div key={b.id} initial={{ rotate: -20, scale: 0 }} animate={{ rotate: 0, scale: 1 }} className="w-28 rounded-2xl bg-gold-100 p-3 dark:bg-gold-900/40">
                <div className="text-4xl">{b.icon}</div>
                <div className="mt-1 text-sm font-extrabold">{b.title}</div>
                <div className="text-[11px] opacity-70">{b.desc}</div>
              </motion.div>
            ))}
          </div>
          {result?.finished ? (
            <Link to="/certificate" className="btn-gold mt-5">استلمي شهادتكِ 📜</Link>
          ) : (
            <button className="btn-primary mt-5" onClick={() => setResult((r) => (r ? { ...r, newBadges: [] } : r))}>رائع!</button>
          )}
        </div>
      </Modal>
    </Page>
  );
}
