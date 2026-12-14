import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CityMap } from '../art/CityMap';
import { Mascot } from '../art/Mascot';
import { Modal, Page, ProgressBar, Stars } from '../components/ui';
import { gradeLabel, levelLabel } from '../data/stations';
import { BADGES, enabledStations, isUnlocked, journeyComplete, totals } from '../lib/progress';
import { sfx } from '../lib/sound';
import { useStore } from '../lib/store';
import type { StationId } from '../lib/types';

export default function MapPage() {
  const { profile, config, signOutStudent } = useStore();
  const nav = useNavigate();
  const [locked, setLocked] = useState(false);
  const s = config.settings;
  const list = useMemo(() => enabledStations(s), [s]);
  if (!profile) return <Navigate to="/" replace />;

  const t = totals(profile);
  const done = new Set(list.filter((st) => profile.stations[st.id]?.completed).map((st) => st.id));
  const current = list.find((st) => !done.has(st.id) && isUnlocked(st.id, profile, s));
  const complete = journeyComplete(profile, s);
  const open = (id: StationId) => {
    if (!isUnlocked(id, profile, s)) {
      sfx.wrong();
      setLocked(true);
      return;
    }
    sfx.click();
    nav(`/station/${id}`);
  };

  return (
    <Page className="pt-5">
      {/* لوحة الطالبة */}
      <section className="card flex flex-wrap items-center gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Mascot size={64} mood={complete ? 'cheer' : 'happy'} />
          <div>
            <h1 className="font-display text-xl font-extrabold text-emerald-800 dark:text-gold-200">مرحبًا يا {profile.name} 🌸</h1>
            <p className="text-sm font-bold text-emerald-700/70 dark:text-emerald-200/70">
              {gradeLabel(profile.grade)} · {levelLabel(profile.level)}
            </p>
          </div>
        </div>
        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <span className="chip text-base">⭐ {profile.points} نقطة</span>
          <span className="chip text-base">🌟 {t.stars} نجمة</span>
          <span className="chip bg-emerald-100 text-base text-emerald-800 dark:bg-emerald-800 dark:text-emerald-100">
            🏁 {t.completed}/{list.length} محطات
          </span>
        </div>
        <div className="w-full">
          <ProgressBar value={list.length ? t.completed / list.length : 0} />
        </div>
      </section>

      {complete && (
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-gradient-to-l from-gold-300 to-gold-500 p-4 shadow-glow">
          <p className="font-display text-xl font-extrabold text-emerald-950">👑 مبارك! أصبحتِ {s.certificateTitle}، شهادتكِ جاهزة.</p>
          <Link to="/certificate" className="btn-primary">عرض شهادة الإنجاز 📜</Link>
        </motion.div>
      )}

      {/* الخريطة */}
      <section className="mt-5 overflow-x-auto rounded-[2rem] shadow-soft" aria-label="خريطة مدينة الضاد">
        <div className="relative aspect-[10/7] min-w-[760px] overflow-hidden rounded-[2rem] border-4 border-gold-300 dark:border-gold-700">
          <CityMap points={list} completed={done} />
          <div className="pointer-events-none absolute inset-0 bg-emerald-950/0 transition dark:bg-emerald-950/25" />
          {/* عنوان الخريطة */}
          <div className="absolute right-4 top-3 rounded-2xl md:right-1/2 md:translate-x-1/2 bg-emerald-800/90 px-5 py-1.5 font-display text-lg font-extrabold text-gold-200 shadow-soft">
            خريطة مدينة الضاد
          </div>
          {list.map((st, i) => {
            const prog = profile.stations[st.id];
            const unlocked = isUnlocked(st.id, profile, s);
            const isCurrent = current?.id === st.id;
            return (
              <motion.button
                key={st.id}
                onClick={() => open(st.id)}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.05 * i, type: 'spring', stiffness: 200, damping: 15 }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                className="group absolute flex -translate-x-1/2 flex-col items-center"
                style={{ left: `${st.x}%`, top: `${st.y}%` }}
                aria-label={`المحطة ${i + 1}: ${st.title}${prog?.completed ? '، مكتملة' : unlocked ? '' : '، مقفلة'}`}
              >
                <span
                  className={`relative grid h-12 w-12 place-items-center rounded-full border-4 font-display text-lg font-extrabold shadow-soft ${
                    prog?.completed
                      ? 'border-gold-300 bg-emerald-600 text-white'
                      : unlocked
                        ? 'border-white bg-gold-400 text-emerald-950'
                        : 'border-white/70 bg-stone-400 text-white'
                  } ${isCurrent ? 'shadow-glow' : ''}`}
                >
                  {prog?.completed ? '✓' : unlocked ? i + 1 : '🔒'}
                  {isCurrent && <span className="absolute inset-0 animate-ping rounded-full border-4 border-gold-300" />}
                </span>
                <span
                  className={`mt-1 whitespace-nowrap rounded-xl px-2.5 py-1 font-display text-[0.82rem] font-extrabold shadow-sm ${
                    unlocked ? 'bg-ivory-50/95 text-emerald-900' : 'bg-stone-200/90 text-stone-500'
                  }`}
                >
                  {st.title}
                </span>
                {prog?.completed && (
                  <span className="mt-0.5 rounded-full bg-white/80 px-1">
                    <Stars n={prog.stars} size={14} />
                  </span>
                )}
                {isCurrent && (
                  <motion.span className="pointer-events-none absolute -top-14" animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}>
                    <Mascot size={52} mood="wave" />
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>
      </section>
      <p className="mt-2 text-center text-xs font-bold text-emerald-700/60 md:hidden">↔️ اسحبي الخريطة لرؤية كل المحطات، أو اختاري من القائمة</p>

      {/* قائمة المحطات للشاشات الصغيرة */}
      <section className="mt-4 grid gap-2 md:hidden" aria-label="قائمة المحطات">
        {list.map((st, i) => {
          const prog = profile.stations[st.id];
          const unlocked = isUnlocked(st.id, profile, s);
          return (
            <button
              key={st.id}
              onClick={() => open(st.id)}
              className={`card flex items-center gap-3 p-3 text-right ${current?.id === st.id ? 'ring-4 ring-gold-300' : ''} ${unlocked ? '' : 'opacity-60'}`}
            >
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-display font-extrabold ${prog?.completed ? 'bg-emerald-600 text-white' : unlocked ? 'bg-gold-400 text-emerald-950' : 'bg-stone-400 text-white'}`}>
                {prog?.completed ? '✓' : unlocked ? i + 1 : '🔒'}
              </span>
              <span className="flex-1">
                <span className="block font-display font-extrabold text-emerald-800 dark:text-gold-200">{st.icon} {st.title}</span>
                <span className="text-xs font-bold opacity-70">{st.subtitle}</span>
              </span>
              {prog?.completed && <Stars n={prog.stars} size={16} />}
            </button>
          );
        })}
      </section>

      {/* الشارات */}
      <section className="card mt-6 p-5">
        <h2 className="font-display text-xl font-extrabold text-emerald-800 dark:text-gold-200">شاراتي 🏅</h2>
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {BADGES.map((b) => {
            const has = profile.badges.includes(b.id);
            return (
              <div
                key={b.id}
                title={b.desc}
                className={`flex flex-col items-center rounded-2xl p-2 text-center transition ${has ? 'bg-gold-100 dark:bg-gold-900/40' : 'opacity-40 grayscale'}`}
              >
                <span className="text-3xl">{b.icon}</span>
                <span className="mt-1 text-[11px] font-bold leading-tight">{b.title}</span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          className="btn-ghost"
          onClick={() => {
            signOutStudent();
            nav('/');
          }}
        >
          تبديل الطالبة ↩
        </button>
      </div>

      <Modal open={locked} onClose={() => setLocked(false)}>
        <div className="text-center">
          <Mascot size={110} mood="think" />
          <p className="mt-3 font-display text-xl font-extrabold text-emerald-800 dark:text-gold-200">هذه المحطة مقفلة 🔒</p>
          <p className="mt-2 text-emerald-800/80 dark:text-ivory-100/80">أكملي المحطة السابقة أولًا لتفتحي هذه المحطة.</p>
          <button className="btn-primary mt-5" onClick={() => setLocked(false)}>حسنًا</button>
        </div>
      </Modal>
    </Page>
  );
}
