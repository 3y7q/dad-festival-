import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lantern, Rosette, Star8, Students } from '../art/Decor';
import { Mascot } from '../art/Mascot';
import { Page, toArabicDigits } from '../components/ui';
import { gradeLabel, levelForGrade, levelLabel } from '../data/stations';
import { useStore } from '../lib/store';
import { sfx } from '../lib/sound';
import type { Level } from '../lib/types';

function nextEvent(mmdd: string, now: Date) {
  const [m, d] = mmdd.split('-').map(Number);
  let target = new Date(now.getFullYear(), (m || 12) - 1, d || 18);
  const endOfDay = new Date(target.getTime() + 86400000);
  if (now >= endOfDay) target = new Date(now.getFullYear() + 1, (m || 12) - 1, d || 18);
  return target;
}

function Countdown({ mmdd }: { mmdd: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const target = nextEvent(mmdd, now);
  const diff = target.getTime() - now.getTime();
  if (diff <= 0) {
    return (
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: [1, 1.04, 1] }} transition={{ repeat: Infinity, duration: 2 }}
        className="rounded-3xl bg-gradient-to-l from-gold-300 to-gold-500 px-6 py-4 text-center font-display text-2xl font-extrabold text-emerald-950 shadow-glow">
        🎉 اليوم هو اليوم العالمي للغة العربية! 🎉
      </motion.div>
    );
  }
  const parts = [
    { v: Math.floor(diff / 86400000), l: 'يوم' },
    { v: Math.floor((diff / 3600000) % 24), l: 'ساعة' },
    { v: Math.floor((diff / 60000) % 60), l: 'دقيقة' },
    { v: Math.floor((diff / 1000) % 60), l: 'ثانية' },
  ];
  return (
    <div className="flex justify-center gap-2 sm:gap-3" aria-live="off">
      {parts.map((p) => (
        <div key={p.l} className="w-[4.6rem] rounded-2xl border border-gold-300/60 bg-emerald-800/90 py-2 text-center shadow-soft sm:w-24 dark:bg-emerald-900">
          <motion.div key={p.v} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display text-3xl font-extrabold text-gold-300 sm:text-4xl">
            {toArabicDigits(String(p.v).padStart(2, '0'))}
          </motion.div>
          <div className="text-xs font-bold text-ivory-100/80 sm:text-sm">{p.l}</div>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const { config, startJourney, profiles, resumeProfile } = useStore();
  const s = config.settings;
  const nav = useNavigate();
  const grades = useMemo(() => [...s.participatingGrades].sort(), [s.participatingGrades]);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<number | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [err, setErr] = useState('');

  const pickGrade = (g: number) => {
    setGrade(g);
    setLevel(levelForGrade(g));
    sfx.click();
  };

  const start = () => {
    if (name.trim().length < 2) return setErr('اكتبي اسمكِ أولًا يا بطلة 🌸');
    if (!grade) return setErr('اختاري صفكِ الدراسي');
    sfx.win();
    startJourney(name, grade, level ?? levelForGrade(grade));
    nav('/map');
  };

  return (
    <Page className="pt-6">
      {/* البطل */}
      <section className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-emerald-700 via-emerald-800 to-emerald-950 px-6 pb-10 pt-12 text-ivory-50 shadow-soft sm:px-10">
        <div className="bg-arabesque pointer-events-none absolute inset-0 opacity-60" />
        <Rosette size={420} className="pointer-events-none absolute -left-40 -top-40 opacity-25" />
        <Rosette size={300} className="pointer-events-none absolute -bottom-36 -right-24 opacity-20" />
        <Lantern className="absolute left-[44%] top-0 h-28 w-10 max-lg:hidden" />
        <Lantern className="absolute left-[50%] top-0 h-20 w-8 max-lg:hidden" delay={0.8} />
        <Lantern className="absolute left-6 top-0 h-24 w-9 max-sm:hidden" delay={1.4} />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="text-center lg:text-right">
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="chip mx-auto mb-4 bg-white/10 text-gold-200 lg:mx-0">
              <Star8 size={14} /> {s.occasion}
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="gold-text pb-2 font-display text-6xl font-extrabold leading-[1.25] drop-shadow sm:text-7xl lg:text-8xl"
            >
              {s.festivalTitle}
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="mt-2 font-display text-2xl font-bold text-ivory-100 sm:text-3xl">
              {s.slogan}
            </motion.p>
            <p className="mt-3 text-base font-bold text-emerald-100/80">
              {s.schoolName} · إعداد وتنفيذ المعلمة {s.teacherName}
            </p>
            <div className="mt-7">
              <p className="mb-2 text-sm font-bold text-gold-200">العدّ التنازلي لليوم العالمي للغة العربية</p>
              <Countdown mmdd={s.eventDate} />
            </div>
          </div>
          <div className="relative mx-auto flex items-end justify-center">
            <Students className="w-56 sm:w-72" />
            <div className="absolute -top-16 left-0 sm:-left-6">
              <div className="relative">
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.6, type: 'spring' }}
                  className="absolute -top-14 right-16 w-44 rounded-2xl rounded-br-none bg-ivory-50 px-3 py-2 text-center font-display text-sm font-bold text-emerald-900 shadow-soft"
                >
                  أهلًا بكِ! أنا «ضادي»، رفيقتكِ في رحلة الضاد ✨
                </motion.div>
                <Mascot size={170} mood="wave" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* نموذج البدء */}
        <section className="card p-6 sm:p-8" aria-labelledby="start-title">
          <h2 id="start-title" className="font-display text-2xl font-extrabold text-emerald-800 dark:text-gold-200">
            ابدئي رحلتكِ في مدينة الضاد 🗺️
          </h2>
          <div className="mt-5 space-y-5">
            <div>
              <label className="label" htmlFor="sname">اسم الطالبة</label>
              <input
                id="sname"
                className="input"
                placeholder="اكتبي اسمكِ هنا"
                value={name}
                maxLength={40}
                onChange={(e) => {
                  setName(e.target.value);
                  setErr('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && start()}
                autoComplete="off"
              />
            </div>
            <div>
              <span className="label">الصف الدراسي</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {grades.map((g) => (
                  <button
                    key={g}
                    onClick={() => pickGrade(g)}
                    className={`rounded-2xl border-2 px-3 py-3 font-display text-sm font-bold transition ${
                      grade === g
                        ? 'border-gold-400 bg-gold-100 text-emerald-900 shadow-glow dark:bg-gold-800/40 dark:text-gold-100'
                        : 'border-emerald-600/20 bg-white hover:border-gold-300 dark:border-emerald-600/40 dark:bg-emerald-800'
                    }`}
                    aria-pressed={grade === g}
                  >
                    {gradeLabel(g)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">المستوى المناسب</span>
              <div className="grid gap-2 sm:grid-cols-2">
                {([1, 2] as Level[]).map((l) => (
                  <button
                    key={l}
                    onClick={() => setLevel(l)}
                    className={`rounded-2xl border-2 p-3 text-right transition ${
                      level === l
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-800'
                        : 'border-emerald-600/20 bg-white hover:border-emerald-400 dark:border-emerald-600/40 dark:bg-emerald-900'
                    }`}
                    aria-pressed={level === l}
                  >
                    <span className="block font-display font-extrabold text-emerald-800 dark:text-gold-200">{l === 1 ? '🌱 المستوى الأول' : '🌳 المستوى الثاني'}</span>
                    <span className="text-sm text-emerald-700/80 dark:text-emerald-100/70">{levelLabel(l).replace(/^[^(]+/, '')}</span>
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-emerald-700/70 dark:text-emerald-200/60">يُختار المستوى تلقائيًا حسب الصف، ويمكنكِ تغييره.</p>
            </div>
            {err && <p className="rounded-xl bg-rosy-200/60 px-3 py-2 font-bold text-rosy-500">{err}</p>}
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={start} className="btn-gold w-full py-4 text-xl">
              ابدئي رحلة الضاد ✨
            </motion.button>
          </div>

          {profiles.length > 0 && (
            <div className="mt-6 border-t border-gold-200/70 pt-4 dark:border-emerald-700">
              <p className="label">أكملي رحلة سابقة على هذا الجهاز</p>
              <div className="flex flex-wrap gap-2">
                {profiles.slice(0, 8).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      resumeProfile(p.id);
                      nav('/map');
                    }}
                    className="chip bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-800 dark:text-emerald-100"
                  >
                    👧 {p.name} · ⭐ {p.points}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* عن اللغة العربية */}
        <section className="card relative overflow-hidden p-6 sm:p-8">
          <h2 className="font-display text-2xl font-extrabold text-emerald-800 dark:text-gold-200">لماذا نحتفي بلغتنا؟ 💚</h2>
          <p className="mt-3 text-lg leading-loose text-emerald-900/90 dark:text-ivory-100/90">{s.aboutArabic}</p>
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            {[
              { n: '٢٨', l: 'حرفًا' },
              { n: '+٤٠٠', l: 'مليون متحدث' },
              { n: '١٨', l: 'ديسمبر' },
            ].map((f) => (
              <div key={f.l} className="rounded-2xl bg-gradient-to-b from-gold-50 to-gold-100 p-3 dark:from-emerald-800 dark:to-emerald-900">
                <div className="font-display text-2xl font-extrabold text-emerald-700 dark:text-gold-300">{f.n}</div>
                <div className="text-xs font-bold text-emerald-800/70 dark:text-emerald-100/70">{f.l}</div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center gap-3 rounded-2xl bg-teal-500/10 p-3">
            <span className="text-3xl">🗺️</span>
            <p className="text-sm font-bold text-teal-700 dark:text-teal-300">
              عشر محطات ممتعة تنتظركِ: تتبعين الحروف، وتصطادين الأخطاء، وتجمعين النجوم حتى تصبحي «{s.certificateTitle}».
            </p>
          </div>
        </section>
      </div>
    </Page>
  );
}
