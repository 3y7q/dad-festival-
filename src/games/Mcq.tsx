import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { shuffle } from '../lib/progress';
import type { McqQuestion } from '../lib/types';
import { Prompt, type GameProps } from './common';

export function Mcq({ q, onAnswer, locked, reveal }: GameProps<McqQuestion>) {
  const order = useMemo(() => shuffle(q.choices.map((_, i) => i)), [q]);
  const [wrong, setWrong] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const isShortChoice = q.choices.every((c) => c.length <= 2);

  const pick = (i: number) => {
    if (locked || wrong.includes(i)) return;
    setPicked(i);
    const ok = i === q.answer;
    if (!ok) setWrong((w) => [...w, i]);
    onAnswer(ok);
  };

  return (
    <div>
      <Prompt text={q.prompt} focus={q.focus} emoji={q.emoji} speakText={q.speak} />
      <div className={`mx-auto mt-6 grid max-w-2xl gap-3 ${isShortChoice ? 'grid-cols-2 sm:grid-cols-4' : order.length > 3 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
        {order.map((i) => {
          const isRight = (reveal || (locked && picked === i)) && i === q.answer;
          const isWrong = wrong.includes(i);
          return (
            <motion.button
              key={i}
              onClick={() => pick(i)}
              disabled={locked || isWrong}
              whileTap={{ scale: 0.95 }}
              animate={isWrong && picked === i ? { x: [0, -8, 8, -6, 6, 0] } : isRight ? { scale: [1, 1.08, 1] } : {}}
              className={`choice ${isShortChoice ? 'min-h-[84px] text-5xl' : ''} ${
                isRight ? '!border-emerald-500 !bg-emerald-500 !text-white' : ''
              } ${isWrong ? '!border-rosy-300 !bg-rosy-200/50 !text-rosy-500 line-through decoration-2 opacity-70' : ''}`}
            >
              {q.choices[i]}
              {isRight && <span className="absolute left-3 text-2xl">✓</span>}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
