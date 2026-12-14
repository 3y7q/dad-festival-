import { useMemo, useState } from 'react';
import { Modal } from '../components/ui';
import { STATIONS } from '../data/stations';
import { uid } from '../lib/progress';
import { useStore } from '../lib/store';
import type { Question, QuestionType, QLevel } from '../lib/types';
import type { Toast } from './Teacher';

const TYPE_LABEL: Record<QuestionType, string> = {
  mcq: 'اختيار من متعدد',
  'order-letters': 'ترتيب حروف كلمة',
  'order-words': 'ترتيب كلمات جملة',
  match: 'توصيل/مطابقة',
  classify: 'تصنيف في مجموعتين',
  spot: 'اكتشاف خطأ إملائي وتصحيحه',
};
const LEVEL_LABEL: Record<QLevel, string> = { 0: 'المستويان', 1: 'المستوى الأول', 2: 'المستوى الثاني' };
const EDITABLE_STATIONS = STATIONS.filter((s) => s.id !== 'trace' && s.id !== 'final');

function blank(type: QuestionType, station: Question['station'], level: QLevel): Question {
  const base = { id: 'c-' + uid(), station, level };
  switch (type) {
    case 'mcq':
      return { ...base, type, prompt: '', choices: ['', '', ''], answer: 0 };
    case 'order-letters':
      return { ...base, type, prompt: 'رتّبي الحروف لتكوين اسم الصورة', word: '', emoji: '' };
    case 'order-words':
      return { ...base, type, prompt: 'رتّبي الكلمات لتكوين جملة مفيدة', sentence: '' };
    case 'match':
      return { ...base, type, prompt: 'صِلي كل كلمة بما يناسبها', pairs: [['', ''], ['', ''], ['', '']] };
    case 'classify':
      return { ...base, type, prompt: 'صنّفي الكلمات', groups: ['اللام الشمسية ☀️', 'اللام القمرية 🌙'], items: [['', 0], ['', 1]], speakItems: true };
    case 'spot':
      return { ...base, type, prompt: 'اكتشفي الكلمة الخاطئة إملائيًا ثم اختاري تصحيحها', sentence: '', wrongIndex: 0, choices: ['', '', ''], answer: 0 };
  }
}

export function validate(q: Question): string | null {
  const empty = (s?: string) => !s || !s.trim();
  if (empty(q.prompt)) return 'اكتبي نص السؤال';
  switch (q.type) {
    case 'mcq':
    case 'spot':
      if (q.choices.length < 2 || q.choices.some(empty)) return 'أكملي جميع الاختيارات (اختياران على الأقل)';
      if (new Set(q.choices.map((c) => c.trim())).size !== q.choices.length) return 'يوجد اختياران متطابقان';
      if (q.answer < 0 || q.answer >= q.choices.length) return 'حدّدي الإجابة الصحيحة';
      if (q.type === 'spot') {
        const n = q.sentence.trim().split(/\s+/).length;
        if (empty(q.sentence) || n < 2) return 'اكتبي جملة من كلمتين على الأقل';
        if (q.wrongIndex < 0 || q.wrongIndex >= n) return 'حدّدي الكلمة الخاطئة';
      }
      return null;
    case 'order-letters':
      return Array.from(q.word.trim()).length < 2 || /\s/.test(q.word.trim()) ? 'اكتبي كلمة واحدة من حرفين على الأقل' : null;
    case 'order-words':
      return q.sentence.trim().split(/\s+/).length < 2 ? 'اكتبي جملة من كلمتين على الأقل' : null;
    case 'match':
      if (q.pairs.length < 2 || q.pairs.some(([a, b]) => empty(a) || empty(b))) return 'أكملي جميع الأزواج (زوجان على الأقل)';
      if (new Set(q.pairs.map((p) => p[0].trim())).size !== q.pairs.length || new Set(q.pairs.map((p) => p[1].trim())).size !== q.pairs.length) return 'لا تكرري البطاقة نفسها';
      return null;
    case 'classify':
      if (q.groups.some(empty)) return 'اكتبي اسمي المجموعتين';
      if (q.items.length < 2 || q.items.some(([t]) => empty(t))) return 'أكملي الكلمات (كلمتان على الأقل)';
      return null;
  }
}

function summary(q: Question) {
  switch (q.type) {
    case 'mcq':
      return `${q.prompt} ${q.focus ? `«${q.focus}»` : ''} ← ${q.choices[q.answer]}`;
    case 'order-letters':
      return `${q.emoji ?? ''} ${q.word}`;
    case 'order-words':
      return q.sentence;
    case 'match':
      return `${q.prompt}: ${q.pairs.map((p) => p.join('↔')).join('، ')}`;
    case 'classify':
      return `${q.items.map((i) => i[0]).join('، ')}`;
    case 'spot':
      return `${q.sentence} ← ${q.choices[q.answer]}`;
  }
}

function ListEditor({ values, onChange, min = 2, answer, onAnswer, placeholder }: { values: string[]; onChange: (v: string[]) => void; min?: number; answer?: number; onAnswer?: (i: number) => void; placeholder?: string }) {
  return (
    <div className="space-y-2">
      {values.map((v, i) => (
        <div key={i} className="flex items-center gap-2">
          {onAnswer && (
            <input type="radio" name="answer" checked={answer === i} onChange={() => onAnswer(i)} className="h-5 w-5 accent-emerald-600" aria-label="الإجابة الصحيحة" />
          )}
          <input className="input py-2" value={v} placeholder={placeholder ?? `الاختيار ${i + 1}`} onChange={(e) => onChange(values.map((x, j) => (j === i ? e.target.value : x)))} />
          {values.length > min && (
            <button
              type="button"
              className="text-rosy-500"
              onClick={() => {
                onChange(values.filter((_, j) => j !== i));
                if (onAnswer && answer !== undefined && answer >= i && answer > 0) onAnswer(answer === i ? 0 : answer - 1);
              }}
            >
              ✕
            </button>
          )}
        </div>
      ))}
      {values.length < 6 && <button type="button" className="text-sm font-bold text-emerald-700 dark:text-emerald-300" onClick={() => onChange([...values, ''])}>➕ إضافة</button>}
      {onAnswer && <p className="text-xs opacity-60">حدّدي الدائرة بجانب الإجابة الصحيحة. تُخلط الاختيارات تلقائيًا للطالبة.</p>}
    </div>
  );
}

function Editor({ q, onChange }: { q: Question; onChange: (q: Question) => void }) {
  const set = (patch: Partial<Question>) => onChange({ ...q, ...patch } as Question);
  const text = (label: string, value: string | undefined, key: string, ph?: string) => (
    <div>
      <span className="label">{label}</span>
      <input className="input py-2" value={value ?? ''} placeholder={ph} onChange={(e) => set({ [key]: e.target.value } as Partial<Question>)} />
    </div>
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <span className="label">المحطة</span>
          <select className="input py-2" value={q.station} onChange={(e) => set({ station: e.target.value as Question['station'] })}>
            {EDITABLE_STATIONS.map((s) => <option key={s.id} value={s.id}>{s.number}. {s.title}</option>)}
          </select>
        </div>
        <div>
          <span className="label">المستوى</span>
          <select className="input py-2" value={q.level} onChange={(e) => set({ level: +e.target.value as QLevel })}>
            {([0, 1, 2] as QLevel[]).map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
          </select>
        </div>
      </div>
      {text('نص السؤال', q.prompt, 'prompt')}
      {q.type === 'mcq' && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {text('نص بارز (اختياري)', q.focus, 'focus', 'كلمة أو جملة')}
            {text('رمز/صورة تعبيرية (اختياري)', q.emoji, 'emoji', '🌙')}
            {text('نص يُنطق (اختياري)', q.speak, 'speak', 'للاستماع')}
          </div>
          <div>
            <span className="label">الاختيارات</span>
            <ListEditor values={q.choices} onChange={(choices) => set({ choices })} answer={q.answer} onAnswer={(answer) => set({ answer })} />
          </div>
        </>
      )}
      {q.type === 'order-letters' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {text('الكلمة الصحيحة', q.word, 'word')}
          {text('صورة تعبيرية مساعدة', q.emoji, 'emoji', '🍎')}
        </div>
      )}
      {q.type === 'order-words' && text('الجملة الصحيحة (تُفصل الكلمات بمسافات)', q.sentence, 'sentence')}
      {q.type === 'match' && (
        <div>
          <span className="label">الأزواج المتطابقة</span>
          <div className="space-y-2">
            {q.pairs.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <input className="input py-2" value={p[0]} onChange={(e) => set({ pairs: q.pairs.map((x, j) => (j === i ? [e.target.value, x[1]] : x)) })} />
                <span>↔</span>
                <input className="input py-2" value={p[1]} onChange={(e) => set({ pairs: q.pairs.map((x, j) => (j === i ? [x[0], e.target.value] : x)) })} />
                {q.pairs.length > 2 && <button type="button" className="text-rosy-500" onClick={() => set({ pairs: q.pairs.filter((_, j) => j !== i) })}>✕</button>}
              </div>
            ))}
            {q.pairs.length < 6 && <button type="button" className="text-sm font-bold text-emerald-700 dark:text-emerald-300" onClick={() => set({ pairs: [...q.pairs, ['', '']] })}>➕ إضافة زوج</button>}
          </div>
        </div>
      )}
      {q.type === 'classify' && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((g) => (
              <div key={g}>
                <span className="label">اسم المجموعة {g + 1}</span>
                <input className="input py-2" value={q.groups[g]} onChange={(e) => set({ groups: (g === 0 ? [e.target.value, q.groups[1]] : [q.groups[0], e.target.value]) as [string, string] })} />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <span className="label">الكلمات</span>
            {q.items.map((it, i) => (
              <div key={i} className="flex items-center gap-2">
                <input className="input py-2" value={it[0]} onChange={(e) => set({ items: q.items.map((x, j) => (j === i ? [e.target.value, x[1]] : x)) })} />
                <select className="input w-48 py-2" value={it[1]} onChange={(e) => set({ items: q.items.map((x, j) => (j === i ? [x[0], +e.target.value as 0 | 1] : x)) })}>
                  <option value={0}>{q.groups[0] || 'المجموعة 1'}</option>
                  <option value={1}>{q.groups[1] || 'المجموعة 2'}</option>
                </select>
                {q.items.length > 2 && <button type="button" className="text-rosy-500" onClick={() => set({ items: q.items.filter((_, j) => j !== i) })}>✕</button>}
              </div>
            ))}
            {q.items.length < 10 && <button type="button" className="text-sm font-bold text-emerald-700 dark:text-emerald-300" onClick={() => set({ items: [...q.items, ['', 0]] })}>➕ إضافة كلمة</button>}
          </div>
          <label className="flex items-center gap-2 font-bold">
            <input type="checkbox" checked={!!q.speakItems} onChange={(e) => set({ speakItems: e.target.checked })} className="h-5 w-5 accent-emerald-600" />
            نطق الكلمة عند لمسها
          </label>
        </>
      )}
      {q.type === 'spot' && (
        <>
          {text('الجملة كما تظهر (وفيها كلمة خاطئة)', q.sentence, 'sentence')}
          {q.sentence.trim() && (
            <div>
              <span className="label">اضغطي على الكلمة الخاطئة</span>
              <div className="flex flex-wrap gap-2">
                {q.sentence.trim().split(/\s+/).map((w, i) => (
                  <button type="button" key={i} onClick={() => set({ wrongIndex: i })} className={`rounded-xl px-3 py-1.5 font-bold ${q.wrongIndex === i ? 'bg-rosy-400 text-white' : 'bg-white dark:bg-emerald-800'}`}>{w}</button>
                ))}
              </div>
            </div>
          )}
          <div>
            <span className="label">اختيارات التصحيح</span>
            <ListEditor values={q.choices} onChange={(choices) => set({ choices })} answer={q.answer} onAnswer={(answer) => set({ answer })} />
          </div>
        </>
      )}
      {text('تلميح يظهر بعد الخطأ (اختياري)', q.hint, 'hint')}
    </div>
  );
}

export function QuestionsTab({ toast }: { toast: Toast }) {
  const { config, bank, saveConfig } = useStore();
  const [station, setStation] = useState<string>('hunter');
  const [level, setLevel] = useState<number>(-1);
  const [editing, setEditing] = useState<Question | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [newType, setNewType] = useState<QuestionType>('mcq');
  const [err, setErr] = useState('');

  const list = useMemo(() => bank.filter((q) => q.station === station && (level < 0 || q.level === level || q.level === 0)), [bank, station, level]);
  const counts = useMemo(() => {
    const c: Record<string, [number, number]> = {};
    for (const q of bank) {
      c[q.station] ??= [0, 0];
      if (q.level !== 2) c[q.station][0]++;
      if (q.level !== 1) c[q.station][1]++;
    }
    return c;
  }, [bank]);

  const persist = async (questions: Question[], msg: string) => {
    try {
      await saveConfig({ ...config, questions });
      toast(msg);
    } catch (e) {
      toast((e as Error).message, 'err');
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    const clean = JSON.parse(JSON.stringify(editing)) as Question;
    const e = validate(clean);
    if (e) return setErr(e);
    const next = isNew ? [...bank, clean] : bank.map((q) => (q.id === clean.id ? clean : q));
    await persist(next, isNew ? 'أُضيف السؤال ✅' : 'حُفظ التعديل ✅');
    setEditing(null);
  };

  const meta = STATIONS.find((s) => s.id === station)!;
  const lowWarning = (counts[station]?.[0] ?? 0) < config.settings.questionsPerStation || (counts[station]?.[1] ?? 0) < config.settings.questionsPerStation;

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap gap-2 p-3">
        {EDITABLE_STATIONS.map((s) => (
          <button key={s.id} onClick={() => setStation(s.id)} className={`rounded-2xl px-3 py-2 text-sm font-bold ${station === s.id ? 'bg-emerald-700 text-gold-100' : 'bg-white/70 dark:bg-emerald-950/50'}`}>
            {s.icon} {s.title}
            <span className="mr-1 text-xs opacity-70">({counts[s.id]?.[0] ?? 0}/{counts[s.id]?.[1] ?? 0})</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <select className="input w-auto py-2" value={level} onChange={(e) => setLevel(+e.target.value)}>
          <option value={-1}>كل المستويات</option>
          <option value={1}>المستوى الأول</option>
          <option value={2}>المستوى الثاني</option>
        </select>
        <select className="input w-auto py-2" value={newType} onChange={(e) => setNewType(e.target.value as QuestionType)}>
          {(Object.keys(TYPE_LABEL) as QuestionType[]).map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
        </select>
        <button
          className="btn-gold py-2"
          onClick={() => {
            setErr('');
            setIsNew(true);
            setEditing(blank(newType, station as Question['station'], level === 2 ? 2 : 1));
          }}
        >
          ➕ سؤال جديد في «{meta.title}»
        </button>
        <span className="text-xs opacity-60">الأرقام بين القوسين: عدد الأسئلة المتاحة (المستوى الأول/الثاني)</span>
      </div>
      {lowWarning && (
        <p className="rounded-2xl bg-gold-100 p-3 text-sm font-bold text-gold-800 dark:bg-gold-900/30 dark:text-gold-200">
          تنبيه: عدد الأسئلة في هذه المحطة لأحد المستويين أقل من «عدد الأسئلة لكل محطة» ({config.settings.questionsPerStation})، فستظهر الأسئلة المتاحة فقط.
        </p>
      )}
      <div className="grid gap-3">
        {list.map((q) => (
          <div key={q.id} className="card flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap gap-2 text-xs">
                <span className="chip !py-0.5">{TYPE_LABEL[q.type]}</span>
                <span className="chip !py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-800 dark:text-emerald-100">{LEVEL_LABEL[q.level]}</span>
              </div>
              <p className="truncate font-bold">{summary(q)}</p>
            </div>
            <button
              className="btn-ghost px-3 py-2 text-sm"
              onClick={() => {
                setErr('');
                setIsNew(false);
                setEditing(JSON.parse(JSON.stringify(q)));
              }}
            >
              ✏️ تعديل
            </button>
            <button
              className="btn-ghost px-3 py-2 text-sm text-rosy-500"
              onClick={() => {
                if (confirm('حذف هذا السؤال؟')) void persist(bank.filter((x) => x.id !== q.id), 'حُذف السؤال');
              }}
            >
              🗑️
            </button>
          </div>
        ))}
        {list.length === 0 && <p className="p-6 text-center opacity-60">لا توجد أسئلة هنا بعد.</p>}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} wide>
        {editing && (
          <div>
            <h3 className="mb-4 font-display text-xl font-extrabold">{isNew ? 'سؤال جديد' : 'تعديل السؤال'} · {TYPE_LABEL[editing.type]}</h3>
            <Editor q={editing} onChange={setEditing} />
            {err && <p className="mt-3 rounded-xl bg-rosy-200/60 px-3 py-2 font-bold text-rosy-500">{err}</p>}
            <div className="mt-5 flex gap-3">
              <button className="btn-primary" onClick={saveEdit}>💾 حفظ</button>
              <button className="btn-ghost" onClick={() => setEditing(null)}>إلغاء</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
