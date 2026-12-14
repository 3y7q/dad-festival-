/* مؤثرات صوتية مُولَّدة بـ Web Audio (بلا ملفات خارجية) + نطق عربي بـ Web Speech */

let ctx: AudioContext | null = null;
let enabled = true;
let speechEnabled = true;

export function configureSound(opts: { sfx: boolean; speech: boolean }) {
  enabled = opts.sfx;
  speechEnabled = opts.speech;
}

function ac(): AudioContext | null {
  if (!enabled) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() {
    tone(660, 0, 0.08, 'triangle', 0.08);
  },
  correct() {
    tone(784, 0, 0.18, 'triangle');
    tone(1046, 0.1, 0.28, 'triangle');
    tone(1318, 0.2, 0.35, 'sine', 0.12);
  },
  wrong() {
    // نغمة لطيفة غير مُحبِطة
    tone(392, 0, 0.18, 'sine', 0.12);
    tone(330, 0.14, 0.25, 'sine', 0.1);
  },
  pop() {
    tone(880, 0, 0.06, 'square', 0.05);
  },
  win() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.15));
  },
  star() {
    tone(1568, 0, 0.12, 'sine', 0.1);
    tone(2093, 0.08, 0.2, 'sine', 0.08);
  },
};

let arVoice: SpeechSynthesisVoice | null | undefined;
function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = speechSynthesis.getVoices();
  arVoice =
    voices.find((v) => v.lang === 'ar-SA') ?? voices.find((v) => v.lang?.toLowerCase().startsWith('ar')) ?? null;
  return arVoice;
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  speechSynthesis.onvoiceschanged = () => pickVoice();
}

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** ينطق النص بالعربية؛ يعيد false إذا لم يتوفر صوت عربي على الجهاز */
export function speak(text: string): boolean {
  if (!speechEnabled || !canSpeak()) return false;
  const voice = arVoice === undefined ? pickVoice() : arVoice;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ar-SA';
  if (voice) u.voice = voice;
  u.rate = 0.8;
  u.pitch = 1.1;
  speechSynthesis.speak(u);
  return !!voice || speechSynthesis.getVoices().length === 0;
}
