import { useEffect, useState } from 'react';
import { Modal } from '../components/ui';
import { DEFAULT_SETTINGS, GRADE_NAMES, STATIONS, gradeLabel } from '../data/stations';
import { clearResults, getRoster, isCloud, saveRoster, teacherAuth, type RosterEntry } from '../lib/backend';
import { useStore } from '../lib/store';
import type { Settings } from '../lib/types';
import type { Toast } from './Teacher';

function useDraft() {
  const { config, saveConfig } = useStore();
  const [draft, setDraft] = useState<Settings>(config.settings);
  const [saving, setSaving] = useState(false);
  useEffect(() => setDraft(config.settings), [config.settings]);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const save = async (toast: Toast, patch?: Partial<Settings>) => {
    setSaving(true);
    try {
      await saveConfig({ ...config, settings: { ...draft, ...patch } });
      toast('تم الحفظ بنجاح ✅');
    } catch (e) {
      toast((e as Error).message, 'err');
    } finally {
      setSaving(false);
    }
  };
  return { draft, set, save, saving, dirty: JSON.stringify(draft) !== JSON.stringify(config.settings) };
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <span className="label">{label}</span>
      {children}
      {hint && <p className="mt-1 text-xs text-emerald-700/60 dark:text-emerald-200/60">{hint}</p>}
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-white/70 px-4 py-3 dark:bg-emerald-950/50">
      <span className="font-bold">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-emerald-500' : 'bg-stone-300 dark:bg-stone-600'}`}
      >
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'right-1' : 'right-6'}`} />
      </button>
    </label>
  );
}

async function resizeLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise((res, rej) => {
    img.onload = res;
    img.onerror = rej;
    img.src = url;
  });
  const max = 320;
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL('image/png');
}

export function SettingsTab({ toast }: { toast: Toast }) {
  const { draft, set, save, saving, dirty } = useDraft();
  const text = (k: keyof Settings, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input className="input" value={String(draft[k] ?? '')} onChange={(e) => set(k, e.target.value as never)} />
    </Field>
  );
  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h2 className="mb-4 font-display text-xl font-extrabold">🏫 هوية المهرجان والمدرسة</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {text('festivalTitle', 'عنوان المهرجان')}
          {text('slogan', 'الشعار')}
          {text('occasion', 'المناسبة')}
          {text('eventDate', 'تاريخ المناسبة (شهر-يوم)', 'مثال: 12-18 ليوم ١٨ ديسمبر — يُستخدم في العدّ التنازلي')}
          {text('schoolName', 'اسم المدرسة')}
          {text('teacherName', 'اسم المعلمة (إعداد وتنفيذ)')}
          {text('principalName', 'اسم مديرة المدرسة')}
          {text('certificateTitle', 'اللقب في الشهادة')}
        </div>
        <div className="mt-4">
          <Field label="نبذة عن اللغة العربية (تظهر في الصفحة الرئيسية)">
            <textarea className="input min-h-[110px]" value={draft.aboutArabic} onChange={(e) => set('aboutArabic', e.target.value)} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          {draft.logo ? <img src={draft.logo} alt="الشعار" className="h-20 w-20 rounded-xl bg-white object-contain p-1 shadow" /> : <span className="text-sm font-bold opacity-70">لا يوجد شعار مرفوع</span>}
          <label className="btn-ghost cursor-pointer py-2">
            📤 رفع شعار المدرسة
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) set('logo', await resizeLogo(f));
              }}
            />
          </label>
          {draft.logo && <button className="btn-ghost py-2" onClick={() => set('logo', null)}>إزالة الشعار</button>}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-display text-xl font-extrabold">🎮 إعدادات اللعب</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="عدد الأسئلة لكل محطة">
            <input type="number" min={1} max={20} className="input" value={draft.questionsPerStation} onChange={(e) => set('questionsPerStation', Math.max(1, Math.min(20, +e.target.value || 1)))} />
          </Field>
          <Field label="عدد أسئلة التحدي الكبير">
            <input type="number" min={3} max={30} className="input" value={draft.finalQuestions} onChange={(e) => set('finalQuestions', Math.max(3, Math.min(30, +e.target.value || 3)))} />
          </Field>
          <Field label="عدد الحروف في محطة التتبع">
            <input type="number" min={1} max={8} className="input" value={draft.traceLetters} onChange={(e) => set('traceLetters', Math.max(1, Math.min(8, +e.target.value || 1)))} />
          </Field>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <Toggle label="🔊 المؤثرات الصوتية" checked={draft.sfx} onChange={(v) => set('sfx', v)} />
          <Toggle label="🗣️ النطق الصوتي للحروف والكلمات" checked={draft.speech} onChange={(v) => set('speech', v)} />
          <Toggle label="🔓 فتح جميع المحطات دون ترتيب" checked={draft.openAllStations} onChange={(v) => set('openAllStations', v)} />
        </div>
        <h3 className="mb-2 mt-6 font-display font-extrabold">تفعيل المحطات أو إخفاؤها</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STATIONS.map((s) => (
            <Toggle
              key={s.id}
              label={`${s.icon} ${s.number}. ${s.title}`}
              checked={draft.enabledStations[s.id]}
              onChange={(v) => set('enabledStations', { ...draft.enabledStations, [s.id]: v })}
            />
          ))}
        </div>
      </section>

      <div className="sticky bottom-4 z-10 flex justify-center">
        <button className="btn-gold px-10 py-4 text-lg" disabled={!dirty || saving} onClick={() => save(toast)}>
          {saving ? '…جارٍ الحفظ' : dirty ? '💾 حفظ التغييرات' : '✓ كل التغييرات محفوظة'}
        </button>
      </div>
    </div>
  );
}

export function StudentsTab({ toast }: { toast: Toast }) {
  const { draft, set, save, saving } = useDraft();
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [bulk, setBulk] = useState('');
  const [bulkGrade, setBulkGrade] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRoster()
      .then(setRoster)
      .catch((e) => toast(e.message, 'err'))
      .finally(() => setLoading(false));
  }, [toast]);

  const persist = async (list: RosterEntry[]) => {
    setRoster(list);
    try {
      await saveRoster(list);
      toast('تم حفظ قائمة الطالبات ✅');
    } catch (e) {
      toast((e as Error).message, 'err');
    }
  };

  const add = () => {
    const names = bulk.split(/\n|،|,/).map((n) => n.trim().replace(/\s+/g, ' ')).filter((n) => n.length > 1);
    if (!names.length) return;
    const existing = new Set(roster.map((r) => `${r.name}|${r.grade}`));
    const added = names.filter((n) => !existing.has(`${n}|${bulkGrade}`)).map((name) => ({ name, grade: bulkGrade }));
    void persist([...roster, ...added]);
    setBulk('');
  };

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h2 className="mb-1 font-display text-xl font-extrabold">🎓 الصفوف المشاركة</h2>
        <p className="mb-4 text-sm opacity-70">تظهر هذه الصفوف فقط في صفحة البداية.</p>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5, 6].map((g) => {
            const on = draft.participatingGrades.includes(g);
            return (
              <button
                key={g}
                onClick={() => set('participatingGrades', on ? draft.participatingGrades.filter((x) => x !== g) : [...draft.participatingGrades, g].sort())}
                className={`rounded-2xl border-2 px-4 py-2 font-bold ${on ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-emerald-600/20 bg-white dark:bg-emerald-900'}`}
              >
                {on ? '✓ ' : ''}{gradeLabel(g)}
              </button>
            );
          })}
        </div>
        <button
          className="btn-primary mt-4"
          disabled={saving || draft.participatingGrades.length === 0}
          onClick={() => save(toast)}
        >
          حفظ الصفوف
        </button>
      </section>

      <section className="card p-6">
        <h2 className="mb-1 font-display text-xl font-extrabold">👧 أسماء الطالبات</h2>
        <p className="mb-4 text-sm opacity-70">
          القائمة خاصة بكِ ولا تظهر للطالبات. تُستخدم لمتابعة من بدأت الرحلة ومن لم تبدأ في تبويب النتائج. اكتبي كل اسم في سطر.
        </p>
        <div className="grid gap-3 md:grid-cols-[1fr_200px]">
          <textarea className="input min-h-[120px]" placeholder={'سارة محمد\nنورة عبدالله'} value={bulk} onChange={(e) => setBulk(e.target.value)} />
          <div className="space-y-3">
            <select className="input" value={bulkGrade} onChange={(e) => setBulkGrade(+e.target.value)}>
              {[1, 2, 3, 4, 5, 6].map((g) => <option key={g} value={g}>الصف {GRADE_NAMES[g]}</option>)}
            </select>
            <button className="btn-primary w-full" onClick={add}>➕ إضافة</button>
          </div>
        </div>
        {loading ? (
          <p className="mt-4">…</p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((g) => {
              const list = roster.filter((r) => r.grade === g);
              if (!list.length) return null;
              return (
                <div key={g} className="rounded-2xl bg-white/70 p-4 dark:bg-emerald-950/40">
                  <h3 className="mb-2 font-display font-extrabold">الصف {GRADE_NAMES[g]} ({list.length})</h3>
                  <ul className="space-y-1">
                    {list.map((r) => (
                      <li key={r.name} className="flex items-center justify-between rounded-lg px-2 py-1 hover:bg-gold-50 dark:hover:bg-emerald-900">
                        <span>{r.name}</span>
                        <button className="text-sm text-rosy-500" aria-label={`حذف ${r.name}`} onClick={() => persist(roster.filter((x) => !(x.name === r.name && x.grade === r.grade)))}>✕</button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export function ResetTab({ toast }: { toast: Toast }) {
  const { config, saveConfig } = useStore();
  const [confirm, setConfirm] = useState<null | 'round' | 'settings' | 'questions'>(null);
  const [oldP, setOldP] = useState('');
  const [newP, setNewP] = useState('');

  const doReset = async () => {
    try {
      if (confirm === 'round') {
        await clearResults();
        await saveConfig({ ...config, settings: { ...config.settings, roundId: 'r' + Date.now().toString(36) } });
        toast('بدأت دورة جديدة للمسابقة، وصُفّرت النتائج ✅');
      } else if (confirm === 'settings') {
        await saveConfig({ ...config, settings: { ...DEFAULT_SETTINGS, roundId: config.settings.roundId } });
        toast('استُعيدت الإعدادات الافتراضية ✅');
      } else if (confirm === 'questions') {
        await saveConfig({ ...config, questions: null });
        toast('استُعيد بنك الأسئلة الافتراضي ✅');
      }
    } catch (e) {
      toast((e as Error).message, 'err');
    }
    setConfirm(null);
  };

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h2 className="mb-4 font-display text-xl font-extrabold">♻️ إعادة الضبط</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <button className="btn-ghost border-rosy-300 text-rosy-500" onClick={() => setConfirm('round')}>إعادة ضبط المسابقة (حذف النتائج والتقدم)</button>
          <button className="btn-ghost" onClick={() => setConfirm('settings')}>استعادة الإعدادات الافتراضية</button>
          <button className="btn-ghost" onClick={() => setConfirm('questions')}>استعادة بنك الأسئلة الافتراضي</button>
        </div>
        <p className="mt-3 text-sm opacity-70">إعادة ضبط المسابقة تحذف كل النتائج، وتُصفّر تقدم الطالبات على أي جهاز بمجرد فتح الموقع عليه.</p>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-display text-xl font-extrabold">🔐 الحماية</h2>
        {isCloud ? (
          <p className="leading-loose">
            اللوحة محمية بحساب Supabase. لتغيير كلمة المرور أو إضافة معلمة أخرى استخدمي لوحة Supabase (Authentication) ثم أضيفي بريدها في جدول <code>admins</code>.
          </p>
        ) : (
          <form
            className="grid max-w-xl gap-3 md:grid-cols-[1fr_1fr_auto]"
            onSubmit={async (e) => {
              e.preventDefault();
              if (newP.length < 6) return toast('كلمة المرور الجديدة قصيرة', 'err');
              try {
                await teacherAuth.changeLocalPassword(oldP, newP);
                setOldP('');
                setNewP('');
                toast('تم تغيير كلمة المرور ✅');
              } catch (err) {
                toast((err as Error).message, 'err');
              }
            }}
          >
            <input type="password" className="input" placeholder="كلمة المرور الحالية" value={oldP} onChange={(e) => setOldP(e.target.value)} dir="ltr" />
            <input type="password" className="input" placeholder="كلمة المرور الجديدة" value={newP} onChange={(e) => setNewP(e.target.value)} dir="ltr" />
            <button className="btn-primary">تغيير</button>
          </form>
        )}
        {!isCloud && (
          <p className="mt-4 rounded-2xl bg-gold-100 p-3 text-sm font-bold text-gold-800 dark:bg-gold-900/30 dark:text-gold-200">
            ملاحظة: في الوضع المحلي تحمي كلمة المرور اللوحة على هذا الجهاز فقط. لحماية حقيقية ومشاركة النتائج بين الأجهزة فعّلي Supabase (راجعي ملف README).
          </p>
        )}
      </section>

      <Modal open={!!confirm} onClose={() => setConfirm(null)}>
        <h3 className="font-display text-xl font-extrabold">هل أنتِ متأكدة؟</h3>
        <p className="mt-2">لا يمكن التراجع عن هذا الإجراء.</p>
        <div className="mt-5 flex gap-3">
          <button className="btn-primary bg-none bg-rosy-500" onClick={doReset}>نعم، نفّذي</button>
          <button className="btn-ghost" onClick={() => setConfirm(null)}>إلغاء</button>
        </div>
      </Modal>
    </div>
  );
}
