import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { shuffle } from '../lib/progress';
import { sfx, speak } from '../lib/sound';
import type { ClassifyQuestion, MatchQuestion, SpotQuestion } from '../lib/types';
import { Prompt, type GameProps } from './common';

const PAIR_COLORS = ['bg-emerald-500', 'bg-teal-500', 'bg-gold-500', 'bg-rosy-400', 'bg-emerald-700', 'bg-teal-700'];

/* ------------------------- التوصيل والمطابقة ------------------------- */
export function Match({ q, onAnswer, locked }: GameProps<MatchQuestion>) {
  const rightOrder = useMemo(() => shuffle(q.pairs.map((_, i) => i)), [q]);
  const leftOrder = useMemo(() => shuffle(q.pairs.map((_, i) => i)), [q]);
  const [selA, setSelA] = useState<number | null>(null);
  const [selB, setSelB] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [bad, setBad] = useState<[number, number] | null>(null);
  const [mistakes, setMistakes] = useState(0);

  const tryPair = (a: number | null, b: number | null) => {
    if (a === null || b === null) return;
    if (a === b) {
      sfx.correct();
      const next = [...matched, a];
      setMatched(next);
      if (next.length === q.pairs.length) onAnswer(mistakes <= 1, true);
    } else {
      sfx.wrong();
      setMistakes((m) => m + 1);
      setBad([a, b]);
      setTimeout(() => setBad(null), 600);
    }
    setSelA(null);
    setSelB(null);
  };

  const cell = (side: 'a' | 'b', i: number) => {
    const isMatched = matched.includes(i);
    const color = PAIR_COLORS[matched.indexOf(i) % PAIR_COLORS.length];
    const selected = side === 'a' ? selA === i : selB === i;
    const isBad = bad && (side === 'a' ? bad[0] === i : bad[1] === i);
    return (
      <motion.button
        key={side + i}
        disabled={locked || isMatched}
        animate={isBad ? { x: [0, -8, 8, -6, 6, 0] } : isMatched ? { scale: [1, 1.06, 1] } : {}}
        onClick={() => {
          sfx.click();
          if (side === 'a') {
            setSelA(i);
            tryPair(i, selB);
          } else {
            setSelB(i);
            tryPair(selA, i);
          }
        }}
        className={`choice min-h-[60px] text-lg sm:text-xl ${isMatched ? `${color} !border-transparent !text-white` : ''} ${
          selected ? '!border-gold-400 shadow-glow' : ''
        } ${isBad ? '!border-rosy-400 !bg-rosy-200/60' : ''}`}
      >
        {side === 'a' ? q.pairs[i][0] : q.pairs[i][1]}
      </motion.button>
    );
  };

  return (
    <div>
      <Prompt text={q.prompt} />
      <p className="mt-2 text-center text-sm font-bold text-emerald-700/70 dark:text-emerald-200/70">المسي بطاقة من العمود الأول ثم ما يناسبها من العمود الثاني</p>
      <div className="mx-auto mt-5 grid max-w-xl grid-cols-2 gap-x-8 gap-y-3 sm:gap-x-16">
        <div className="space-y-3">{rightOrder.map((i) => cell('a', i))}</div>
        <div className="space-y-3">{leftOrder.map((i) => cell('b', i))}</div>
      </div>
    </div>
  );
}

/* ------------------------- التصنيف ------------------------- */
export function Classify({ q, onAnswer, locked }: GameProps<ClassifyQuestion>) {
  const order = useMemo(() => shuffle(q.items.map((_, i) => i)), [q]);
  const [placed, setPlaced] = useState<Record<number, 0 | 1>>({});
  const [sel, setSel] = useState<number | null>(null);
  const [badBin, setBadBin] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);

  const drop = (item: number, bin: 0 | 1) => {
    if (locked || placed[item] !== undefined) return;
    if (q.items[item][1] === bin) {
      sfx.correct();
      const next = { ...placed, [item]: bin };
      setPlaced(next);
      if (Object.keys(next).length === q.items.length) onAnswer(mistakes <= 1, true);
    } else {
      sfx.wrong();
      setMistakes((m) => m + 1);
      setBadBin(bin);
      setTimeout(() => setBadBin(null), 600);
    }
    setSel(null);
  };

  const onDragEnd = (item: number, e: PointerEvent | MouseEvent | TouchEvent) => {
    const pt = 'changedTouches' in e ? e.changedTouches[0] : (e as PointerEvent);
    const el = document.elementsFromPoint(pt.clientX, pt.clientY).find((n) => (n as HTMLElement).dataset?.bin !== undefined) as HTMLElement | undefined;
    if (el) drop(item, Number(el.dataset.bin) as 0 | 1);
  };

  return (
    <div>
      <Prompt text={q.prompt} />
      <div className="mt-5 flex min-h-[64px] flex-wrap justify-center gap-3">
        {order
          .filter((i) => placed[i] === undefined)
          .map((i) => (
            <motion.button
              key={i}
              layout
              drag={!locked}
              dragSnapToOrigin
              whileDrag={{ scale: 1.12, zIndex: 20 }}
              onDragEnd={(e) => onDragEnd(i, e as PointerEvent)}
              onTap={() => {
                setSel(i);
                if (q.speakItems) speak(q.items[i][0]);
                else sfx.click();
              }}
              className={`tile !h-auto !w-auto min-h-[56px] cursor-grab px-4 !text-2xl ${sel === i ? 'ring-4 ring-teal-400' : ''}`}
            >
              {q.items[i][0]}
            </motion.button>
          ))}
      </div>
      <div className="mx-auto mt-6 grid max-w-3xl grid-cols-2 gap-4">
        {q.groups.map((g, b) => (
          <motion.button
            key={b}
            data-bin={b}
            onClick={() => sel !== null && drop(sel, b as 0 | 1)}
            animate={badBin === b ? { x: [0, -8, 8, -6, 6, 0] } : {}}
            className={`min-h-[170px] rounded-3xl border-[3px] border-dashed p-3 text-center transition ${
              b === 0 ? 'border-gold-400 bg-gold-50 dark:bg-gold-900/20' : 'border-teal-400 bg-teal-300/10'
            } ${sel !== null ? 'ring-4 ring-gold-200 dark:ring-gold-700/40' : ''} ${badBin === b ? '!border-rosy-400' : ''}`}
          >
            <div className="pointer-events-none font-display text-lg font-extrabold text-emerald-800 dark:text-gold-200">{g}</div>
            <div className="pointer-events-none mt-3 flex flex-wrap justify-center gap-2">
              {Object.entries(placed)
                .filter(([, bin]) => bin === b)
                .map(([i]) => (
                  <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} className="rounded-xl bg-white px-3 py-1.5 font-display text-lg font-bold text-emerald-800 shadow-sm dark:bg-emerald-800 dark:text-ivory-100">
                    {q.items[+i][0]}
                  </motion.span>
                ))}
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------- صيد الخطأ الإملائي ------------------------- */
export function Spot({ q, onAnswer, locked, reveal }: GameProps<SpotQuestion>) {
  const words = useMemo(() => q.sentence.trim().split(/\s+/), [q.sentence]);
  const order = useMemo(() => shuffle(q.choices.map((_, i) => i)), [q]);
  const [found, setFound] = useState(false);
  const [badWord, setBadWord] = useState<number | null>(null);
  const [fixed, setFixed] = useState<number | null>(null);

  const tapWord = (i: number) => {
    if (locked || found) return;
    if (i === q.wrongIndex) {
      sfx.correct();
      setFound(true);
    } else {
      setBadWord(i);
      onAnswer(false);
    }
  };
  const choose = (c: number) => {
    if (locked) return;
    setFixed(c);
    onAnswer(c === q.answer);
  };
  const showFix = reveal || (fixed !== null && fixed === q.answer);

  return (
    <div>
      <Prompt text={q.prompt} />
      <div className="mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-2 rounded-3xl bg-white/70 p-5 dark:bg-emerald-900/50">
        {words.map((w, i) => {
          const isTarget = i === q.wrongIndex;
          return (
            <motion.button
              key={i}
              onClick={() => tapWord(i)}
              animate={badWord === i ? { x: [0, -6, 6, -4, 4, 0] } : {}}
              className={`rounded-xl px-3 py-2 font-display text-2xl font-bold transition sm:text-3xl ${
                isTarget && (found || reveal)
                  ? showFix
                    ? 'bg-emerald-500 text-white'
                    : 'bg-rosy-200 text-rosy-500 line-through'
                  : badWord === i
                    ? 'bg-stone-200 text-stone-500 dark:bg-stone-700 dark:text-stone-300'
                    : 'text-emerald-900 hover:bg-gold-100 dark:text-ivory-100 dark:hover:bg-emerald-800'
              }`}
            >
              {isTarget && showFix ? q.choices[q.answer] : w}
            </motion.button>
          );
        })}
      </div>
      {(found || reveal) && !showFix && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 text-center">
          <p className="font-display text-lg font-bold text-emerald-800 dark:text-gold-200">أحسنتِ! وجدتِ الخطأ، اختاري الكتابة الصحيحة:</p>
          <div className="mx-auto mt-3 grid max-w-xl gap-3 sm:grid-cols-3">
            {order.map((c) => (
              <button key={c} onClick={() => choose(c)} disabled={locked || fixed === c} className={`choice ${fixed === c && c !== q.answer ? '!bg-rosy-200/60 line-through opacity-60' : ''}`}>
                {q.choices[c]}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
