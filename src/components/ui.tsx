import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../lib/store';
import { Star8 } from '../art/Decor';

export function celebrate(big = false) {
  const colors = ['#e9c45a', '#178f69', '#2fb9b3', '#f07aa8', '#fdf8ea'];
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  confetti({ particleCount: big ? 160 : 70, spread: big ? 100 : 70, origin: { y: 0.6 }, colors, disableForReducedMotion: true });
  if (big) {
    setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 60, origin: { x: 0 }, colors }), 250);
    setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 60, origin: { x: 1 }, colors }), 400);
  }
}

export function Stars({ n, max = 3, size = 22 }: { n: number; max?: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} من ${max} نجوم`}>
      {Array.from({ length: max }).map((_, i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} aria-hidden>
          <path
            d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z"
            fill={i < n ? '#e9c45a' : '#d6d3c4'}
            stroke={i < n ? '#a9711a' : '#b8b4a2'}
            strokeWidth="1"
          />
        </svg>
      ))}
    </span>
  );
}

export function ProgressBar({ value, className = '' }: { value: number; className?: string }) {
  return (
    <div className={`h-3 w-full overflow-hidden rounded-full bg-emerald-900/10 dark:bg-white/10 ${className}`}>
      <motion.div
        className="h-full rounded-full bg-gradient-to-l from-gold-300 via-gold-400 to-emerald-500"
        initial={false}
        animate={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }}
        transition={{ type: 'spring', stiffness: 80, damping: 18 }}
      />
    </div>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useStore();
  return (
    <button
      onClick={toggleTheme}
      className="grid h-11 w-11 place-items-center rounded-2xl bg-white/70 text-xl shadow-sm transition hover:scale-105 dark:bg-emerald-800"
      aria-label={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
      title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );
}

export function SchoolBadge({ small = false }: { small?: boolean }) {
  const { config } = useStore();
  const s = config.settings;
  return (
    <Link to="/" className="flex items-center gap-2.5">
      {s.logo ? (
        <img src={s.logo} alt="شعار المدرسة" className={`${small ? 'h-10 w-10' : 'h-12 w-12'} rounded-xl bg-white object-contain p-1 shadow-sm`} />
      ) : (
        <span className={`${small ? 'h-10 w-10' : 'h-12 w-12'} grid place-items-center rounded-xl bg-emerald-700 text-gold-300 shadow-sm`}>
          <Star8 size={small ? 26 : 30} fill="currentColor" />
        </span>
      )}
      <span className="leading-tight">
        <span className="block font-display text-base font-extrabold text-emerald-800 dark:text-gold-200">{s.festivalTitle}</span>
        <span className="block text-xs font-bold text-emerald-700/70 dark:text-emerald-200/70">{s.schoolName}</span>
      </span>
    </Link>
  );
}

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 ${className}`}
    >
      {children}
    </motion.main>
  );
}

/** رسالة منبثقة مؤقتة */
export function useToast() {
  const [msg, setMsg] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3200);
    return () => clearTimeout(t);
  }, [msg]);
  const node = (
    <AnimatePresence>
      {msg && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 30 }}
          role="status"
          className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl px-6 py-3 font-display font-bold text-white shadow-soft ${
            msg.tone === 'ok' ? 'bg-emerald-600' : 'bg-rosy-500'
          }`}
        >
          {msg.text}
        </motion.div>
      )}
    </AnimatePresence>
  );
  const show = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => setMsg({ text, tone }), []);
  return { show, node };
}

export function Modal({ open, onClose, children, wide = false }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-emerald-950/60 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className={`card my-8 w-full ${wide ? 'max-w-5xl' : 'max-w-lg'} p-6`}
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export const toArabicDigits = (n: number | string) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
