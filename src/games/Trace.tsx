import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mascot } from '../art/Mascot';
import { ProgressBar, Stars, celebrate } from '../components/ui';
import { TRACE_SETS } from '../data/questions';
import { POINTS_FIRST_TRY, POINTS_SECOND_TRY, shuffle, starsFor } from '../lib/progress';
import { sfx, speak } from '../lib/sound';
import type { Level } from '../lib/types';
import { SpeakButton } from './common';

type Pt = [number, number];
const EVAL = 180; // دقة شبكة التقييم

function fontFor(text: string, size: number, ctx: CanvasRenderingContext2D) {
  let fs = text.length === 1 ? size * 0.62 : size * 0.42;
  ctx.font = `800 ${fs}px Cairo`;
  const w = ctx.measureText(text).width;
  if (w > size * 0.86) fs = (fs * size * 0.86) / w;
  return `800 ${fs}px Cairo`;
}

function drawGlyph(ctx: CanvasRenderingContext2D, text: string, size: number, mode: 'guide' | 'mask' | 'fill', tol = 0) {
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = fontFor(text, size, ctx);
  const m = ctx.measureText(text);
  const y = size / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  const x = size / 2;
  if (mode === 'guide') {
    ctx.fillStyle = 'rgba(253, 248, 234, 0.10)';
    ctx.fillText(text, x, y);
    ctx.setLineDash([size * 0.012, size * 0.018]);
    ctx.lineWidth = Math.max(2, size * 0.008);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(253, 248, 234, 0.85)';
    ctx.strokeText(text, x, y);
  } else {
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
    ctx.fillText(text, x, y);
    if (mode === 'mask' && tol > 0) {
      ctx.lineWidth = tol;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, x, y);
    }
  }
  ctx.restore();
}

function drawStrokes(ctx: CanvasRenderingContext2D, strokes: Pt[][], size: number, width: number, color: string) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  for (const s of strokes) {
    if (s.length === 1) {
      ctx.beginPath();
      ctx.arc(s[0][0] * size, s[0][1] * size, width / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(s[0][0] * size, s[0][1] * size);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0] * size, s[i][1] * size);
    ctx.stroke();
  }
  ctx.restore();
}

/** تقييم دقة التتبع: الدقة (البقاء داخل الحرف) × التغطية (رسم كامل الحرف) */
export function evaluateTrace(text: string, strokes: Pt[][]): number {
  if (!strokes.length) return 0;
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = c.height = EVAL;
    return c.getContext('2d', { willReadFrequently: true })!;
  };
  const mask = mk();
  drawGlyph(mask, text, EVAL, 'mask', EVAL * 0.07);
  const glyph = mk();
  drawGlyph(glyph, text, EVAL, 'fill');
  const user = mk();
  drawStrokes(user, strokes, EVAL, EVAL * 0.055, '#000');
  const userWide = mk();
  drawStrokes(userWide, strokes, EVAL, EVAL * 0.1, '#000');

  const M = mask.getImageData(0, 0, EVAL, EVAL).data;
  const G = glyph.getImageData(0, 0, EVAL, EVAL).data;
  const U = user.getImageData(0, 0, EVAL, EVAL).data;
  const UW = userWide.getImageData(0, 0, EVAL, EVAL).data;
  let uIn = 0, uAll = 0, gAll = 0, gCov = 0;
  for (let i = 3; i < M.length; i += 4) {
    if (U[i] > 40) {
      uAll++;
      if (M[i] > 40) uIn++;
    }
    if (G[i] > 120) {
      gAll++;
      if (UW[i] > 40) gCov++;
    }
  }
  if (!uAll || !gAll) return 0;
  const precision = uIn / uAll;
  const recall = gCov / gAll;
  if (precision + recall === 0) return 0;
  // المتوسط التوافقي (F1): يجب أن تكون الطالبة دقيقة وتغطي الحرف كاملًا معًا
  return Math.max(0, Math.min(1, (2 * precision * recall) / (precision + recall)));
}

function TraceBoard({ text, onChecked }: { text: string; onChecked: (acc: number) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const guide = useRef<HTMLCanvasElement>(null);
  const draw = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Pt[][]>([]);
  const drawing = useRef(false);
  const [size, setSize] = useState(360);
  const [hasInk, setHasInk] = useState(false);
  const [fontReady, setFontReady] = useState(false);

  useEffect(() => {
    document.fonts.load('800 100px Cairo', text).then(() => setFontReady(true), () => setFontReady(true));
  }, [text]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize(Math.round(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const redraw = useCallback(() => {
    const dpr = window.devicePixelRatio || 1;
    for (const c of [guide.current, draw.current]) {
      if (!c) continue;
      c.width = size * dpr;
      c.height = size * dpr;
      c.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const g = guide.current?.getContext('2d');
    if (g && fontReady) drawGlyph(g, text, size, 'guide');
    const d = draw.current?.getContext('2d');
    if (d) drawStrokes(d, strokes.current, size, size * 0.055, '#e0ad35');
  }, [size, text, fontReady]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  useEffect(() => {
    strokes.current = [];
    setHasInk(false);
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const pos = (e: React.PointerEvent): Pt => {
    const r = draw.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    draw.current!.setPointerCapture(e.pointerId);
    drawing.current = true;
    strokes.current.push([pos(e)]);
    setHasInk(true);
    redrawInk();
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    strokes.current[strokes.current.length - 1].push(pos(e));
    redrawInk();
  };
  const up = () => {
    drawing.current = false;
  };
  const redrawInk = () => {
    const d = draw.current!.getContext('2d')!;
    d.clearRect(0, 0, size, size);
    drawStrokes(d, strokes.current, size, size * 0.055, '#e0ad35');
  };
  const clear = () => {
    strokes.current = [];
    setHasInk(false);
    redrawInk();
    sfx.click();
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        ref={wrap}
        className="relative aspect-square w-full max-w-[440px] overflow-hidden rounded-[2rem] border-[6px] border-[#8a5a2b] bg-gradient-to-br from-[#1f4d3f] to-[#173b31] shadow-soft"
      >
        {/* سبورة: خطوط إرشادية */}
        <div className="pointer-events-none absolute inset-x-6 top-1/2 border-t-2 border-dashed border-white/10" />
        <canvas ref={guide} className="absolute inset-0 h-full w-full" />
        <canvas
          ref={draw}
          className="absolute inset-0 h-full w-full touch-none"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={up}
          aria-label={`لوحة تتبع ${text}`}
        />
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <SpeakButton text={TRACE_SAY[text] ?? text} label="انطقي الحرف" />
        <button className="btn-ghost py-2" onClick={clear}>🧽 امسحي</button>
        <button className="btn-primary py-2" disabled={!hasInk} onClick={() => onChecked(evaluateTrace(text, strokes.current))}>
          ✅ تحقّقي
        </button>
      </div>
    </div>
  );
}

const TRACE_SAY: Record<string, string> = Object.fromEntries(
  [...TRACE_SETS[1], ...TRACE_SETS[2]].map((t) => [t.text, t.text.length === 1 ? `حرف ال${t.say}` : t.say]),
);

export interface TraceResult {
  correct: number;
  total: number;
  points: number;
  accuracy: number;
}

export function TraceGame({ level, count, onFinish }: { level: Level; count: number; onFinish: (r: TraceResult) => void }) {
  const items = useMemo(() => shuffle(TRACE_SETS[level]).slice(0, Math.max(1, count)), [level, count]);
  const [idx, setIdx] = useState(0);
  const [tries, setTries] = useState(0);
  const [last, setLast] = useState<number | null>(null);
  const [scores, setScores] = useState<{ acc: number; pts: number }[]>([]);
  const item = items[idx];
  const PASS = 0.55;

  useEffect(() => {
    const t = setTimeout(() => speak(TRACE_SAY[item.text] ?? item.text), 400);
    return () => clearTimeout(t);
  }, [item]);

  const checked = (acc: number) => {
    setLast(acc);
    if (acc >= PASS) {
      sfx.correct();
      if (acc >= 0.75) celebrate();
    } else sfx.wrong();
    setTries((t) => t + 1);
  };

  const next = () => {
    const acc = last ?? 0;
    const pts = acc >= PASS ? (tries <= 1 ? POINTS_FIRST_TRY : POINTS_SECOND_TRY) : 0;
    const all = [...scores, { acc, pts }];
    setScores(all);
    setLast(null);
    setTries(0);
    if (idx + 1 >= items.length) {
      const accuracy = all.reduce((a, s) => a + Math.min(1, s.acc / 0.8), 0) / all.length;
      onFinish({ correct: all.filter((s) => s.acc >= PASS).length, total: all.length, points: all.reduce((a, s) => a + s.pts, 0), accuracy });
    } else setIdx(idx + 1);
  };

  const pct = last === null ? 0 : Math.round(last * 100);
  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <span className="chip whitespace-nowrap">{idx + 1} / {items.length}</span>
        <ProgressBar value={idx / items.length} />
      </div>
      <h2 className="mb-1 text-center font-display text-2xl font-extrabold text-emerald-800 dark:text-gold-200">
        تتبّعي {item.text.length === 1 ? 'الحرف' : 'الكلمة'} بإصبعكِ أو بالفأرة
      </h2>
      <p className="mb-5 text-center text-sm font-bold text-emerald-700/70 dark:text-emerald-200/70">امشي فوق النقاط بهدوء ولا تنسي النقاط فوق الحروف وتحتها ✨</p>
      <div className="grid items-center gap-6 lg:grid-cols-[1fr_260px]">
        <TraceBoard key={item.text + idx} text={item.text} onChecked={checked} />
        <AnimatePresence mode="wait">
          {last !== null ? (
            <motion.div key="res" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="card p-5 text-center">
              <Mascot size={90} mood={last >= PASS ? 'cheer' : 'think'} className="mx-auto" />
              <div className="mt-2 font-display text-4xl font-extrabold text-emerald-700 dark:text-gold-300">{pct}%</div>
              <div className="mt-1"><Stars n={last >= PASS ? starsFor(Math.min(1, last / 0.8)) : 0} /></div>
              <p className="mt-2 font-display font-bold text-emerald-800 dark:text-ivory-100">
                {last >= 0.75 ? 'أحسنتِ يا بطلة الضاد! خطّكِ جميل 🌟' : last >= PASS ? 'رائع! يمكنكِ أن تكوني أدقّ أكثر.' : 'حاولي مرة أخرى، أنتِ قادرة على النجاح 💪'}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                {last >= PASS ? (
                  <button className="btn-gold" onClick={next}>{idx + 1 >= items.length ? 'إنهاء المحطة 🏁' : 'الحرف التالي ←'}</button>
                ) : (
                  <>
                    <p className="text-xs font-bold text-emerald-700/70">امسحي وأعيدي المحاولة</p>
                    {tries >= 3 && <button className="btn-ghost py-2 text-sm" onClick={next}>تخطّي إلى التالي</button>}
                  </>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div key="tip" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card hidden p-5 text-center lg:block">
              <Mascot size={90} mood="happy" className="mx-auto" />
              <p className="mt-2 font-display font-bold text-emerald-800 dark:text-ivory-100">ابدئي من اليمين كما نكتب بالعربية، ثم اضغطي «تحقّقي».</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
