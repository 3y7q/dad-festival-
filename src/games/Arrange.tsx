import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { shuffle } from '../lib/progress';
import { sfx } from '../lib/sound';
import type { OrderLettersQuestion, OrderWordsQuestion } from '../lib/types';
import { Prompt, type GameProps } from './common';

/** لعبة السحب والإفلات (أو اللمس) لترتيب الحروف أو الكلمات */
function ArrangeCore({
  pieces,
  joiner,
  onAnswer,
  locked,
  reveal,
  big,
}: {
  pieces: string[];
  joiner: string;
  onAnswer: (ok: boolean) => void;
  locked: boolean;
  reveal: boolean;
  big: boolean;
}) {
  const target = pieces.join(joiner);
  const pool = useMemo(() => {
    let p = shuffle(pieces.map((_, i) => i));
    for (let k = 0; k < 6 && pieces.length > 1 && p.map((i) => pieces[i]).join(joiner) === target; k++) p = shuffle(p);
    return p;
  }, [pieces, joiner, target]);
  const [slots, setSlots] = useState<(number | null)[]>(() => pieces.map(() => null));
  const [checked, setChecked] = useState<boolean | null>(null);

  const used = new Set(slots.filter((s): s is number => s !== null));
  const full = slots.every((s) => s !== null);
  const built = slots.map((s) => (s === null ? '' : pieces[s])).join(joiner);

  useEffect(() => {
    if (full && checked === null && !locked) {
      const ok = built === target;
      setChecked(ok);
      onAnswer(ok);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);

  const place = (piece: number, slotIdx?: number) => {
    if (locked || checked !== null) return;
    sfx.pop();
    setSlots((prev) => {
      const next = [...prev];
      const at = slotIdx ?? next.findIndex((s) => s === null);
      if (at < 0) return prev;
      next[at] = piece;
      return next;
    });
  };
  const unplace = (slotIdx: number) => {
    if (locked || checked !== null) return;
    sfx.click();
    setSlots((prev) => prev.map((s, i) => (i === slotIdx ? null : s)));
  };

  const onDragEnd = (piece: number, e: MouseEvent | TouchEvent | PointerEvent) => {
    const pt = 'changedTouches' in e ? e.changedTouches[0] : (e as PointerEvent);
    const el = document.elementsFromPoint(pt.clientX, pt.clientY).find((n) => (n as HTMLElement).dataset?.slot !== undefined) as HTMLElement | undefined;
    if (el) place(piece, Number(el.dataset.slot));
  };

  const tileCls = big ? 'tile' : 'tile !h-auto !w-auto min-h-[56px] px-4 !text-xl sm:!text-2xl';
  const display = reveal ? pieces.map((_, i) => i) : slots;

  return (
    <div className="mt-6 flex flex-col items-center gap-6">
      {/* الخانات */}
      <div className="flex flex-wrap justify-center gap-2.5" dir="rtl">
        {display.map((s, i) => (
          <motion.button
            key={i}
            data-slot={i}
            onClick={() => s !== null && !reveal && unplace(i)}
            animate={checked === false && !reveal ? { x: [0, -8, 8, -6, 6, 0] } : {}}
            className={`${big ? 'h-16 w-16 sm:h-[4.5rem] sm:w-[4.5rem]' : 'min-h-[60px] min-w-[84px] px-3'} grid place-items-center rounded-2xl border-[3px] border-dashed font-display font-extrabold transition ${
              s === null
                ? 'border-emerald-400/60 bg-emerald-50/60 dark:bg-emerald-900/50'
                : checked === true || reveal
                  ? 'border-solid border-emerald-500 bg-emerald-500 text-white'
                  : checked === false
                    ? 'border-solid border-rosy-400 bg-rosy-200/60 text-rosy-500'
                    : 'border-solid border-gold-400 bg-gold-100 text-emerald-900 dark:bg-gold-800/40 dark:text-gold-100'
            } ${big ? 'text-3xl' : 'text-xl sm:text-2xl'}`}
            aria-label={s === null ? `خانة ${i + 1} فارغة` : `خانة ${i + 1}: ${pieces[s]}`}
          >
            {s !== null ? pieces[s] : ''}
          </motion.button>
        ))}
      </div>

      {/* معاينة الكلمة متصلة */}
      {big && (
        <div className="min-h-[3.5rem] font-display text-4xl font-extrabold text-emerald-700 dark:text-gold-200" aria-live="polite">
          {reveal ? target : built}
        </div>
      )}

      {/* الحروف/الكلمات المتاحة */}
      {!reveal && (
        <div className="flex min-h-[72px] flex-wrap justify-center gap-3 rounded-3xl bg-gold-50/70 p-4 dark:bg-emerald-900/40">
          {pool.map((p) =>
            used.has(p) ? (
              <div key={p} className={`${tileCls} opacity-20`} aria-hidden>
                {pieces[p]}
              </div>
            ) : (
              <motion.button
                key={p}
                className={`${tileCls} cursor-grab active:cursor-grabbing`}
                drag={!locked}
                dragSnapToOrigin
                dragElastic={0.6}
                whileDrag={{ scale: 1.15, zIndex: 20, rotate: -4 }}
                whileHover={{ y: -3 }}
                onDragEnd={(e) => onDragEnd(p, e as PointerEvent)}
                onTap={() => place(p)}
                aria-label={`ضعي ${pieces[p]}`}
              >
                {pieces[p]}
              </motion.button>
            ),
          )}
        </div>
      )}
      {!reveal && checked === null && (
        <p className="text-sm font-bold text-emerald-700/70 dark:text-emerald-200/70">اسحبي البطاقة إلى خانتها أو المسيها، والمسي الخانة لإرجاعها.</p>
      )}
    </div>
  );
}

export function OrderLetters({ q, onAnswer, locked, reveal }: GameProps<OrderLettersQuestion>) {
  const pieces = useMemo(() => Array.from(q.word.trim()), [q.word]);
  return (
    <div>
      <Prompt text={q.prompt} emoji={q.emoji} />
      <ArrangeCore pieces={pieces} joiner="" onAnswer={onAnswer} locked={locked} reveal={reveal} big />
    </div>
  );
}

export function OrderWords({ q, onAnswer, locked, reveal }: GameProps<OrderWordsQuestion>) {
  const pieces = useMemo(() => q.sentence.trim().split(/\s+/), [q.sentence]);
  return (
    <div>
      <Prompt text={q.prompt} emoji={q.emoji} />
      <ArrangeCore pieces={pieces} joiner=" " onAnswer={onAnswer} locked={locked} reveal={reveal} big={false} />
    </div>
  );
}
