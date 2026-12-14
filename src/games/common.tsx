import { motion } from 'framer-motion';
import { speak } from '../lib/sound';
import type { Question } from '../lib/types';

export interface GameProps<Q extends Question = Question> {
  q: Q;
  /** ok: صحيح؟ — final: لا تُتاح إعادة المحاولة (للأنشطة التي تُنجز كاملة مثل التوصيل) */
  onAnswer: (ok: boolean, final?: boolean) => void;
  /** انتهى السؤال (لا مزيد من التفاعل) */
  locked: boolean;
  /** إظهار الإجابة الصحيحة */
  reveal: boolean;
}

export function SpeakButton({ text, label = 'استمعي' }: { text: string; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => speak(text)}
      className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 px-3 py-1.5 font-display text-sm font-bold text-teal-700 transition hover:bg-teal-500/25 dark:text-teal-300"
      aria-label={`${label}: ${text}`}
    >
      🔊 {label}
    </button>
  );
}

export function Prompt({ text, focus, emoji, speakText }: { text: string; focus?: string; emoji?: string; speakText?: string }) {
  return (
    <div className="text-center">
      <h2 className="font-display text-xl font-extrabold leading-relaxed text-emerald-800 sm:text-2xl dark:text-gold-200">{text}</h2>
      {(emoji || focus) && (
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-4 flex flex-col items-center gap-2">
          {emoji && <div className="text-6xl sm:text-7xl" aria-hidden>{emoji}</div>}
          {focus && (
            <div className="rounded-2xl border-2 border-dashed border-gold-300 bg-gold-50 px-6 py-3 font-display text-3xl font-extrabold text-emerald-900 sm:text-4xl dark:bg-emerald-800 dark:text-ivory-50">
              {focus}
            </div>
          )}
        </motion.div>
      )}
      {speakText && (
        <div className="mt-3">
          <SpeakButton text={speakText} />
        </div>
      )}
    </div>
  );
}

export const shake = { x: [0, -10, 10, -8, 8, 0], transition: { duration: 0.45 } };
