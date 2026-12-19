import { useEffect, useState } from 'react';
import { Mascot } from '../art/Mascot';
import { Page, useToast } from '../components/ui';
import { isCloud, teacherAuth } from '../lib/backend';
import { QuestionsTab } from './QuestionsTab';
import { ResultsTab } from './ResultsTab';
import { ResetTab, SettingsTab, StudentsTab } from './SettingsTabs';

const TABS = [
  { id: 'results', label: 'النتائج والترتيب', icon: '📊' },
  { id: 'settings', label: 'الإعدادات والهوية', icon: '🎨' },
  { id: 'students', label: 'الطالبات والصفوف', icon: '👧' },
  { id: 'questions', label: 'بنك الأسئلة', icon: '❓' },
  { id: 'reset', label: 'الأمان وإعادة الضبط', icon: '🔐' },
] as const;
type TabId = (typeof TABS)[number]['id'];

function Login({ onDone }: { onDone: () => void }) {
  const firstTime = !isCloud && !teacherAuth.hasLocalPassword();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (firstTime) {
      if (pass.length < 6) return setErr('كلمة المرور يجب ألا تقل عن ٦ أحرف');
      if (pass !== pass2) return setErr('كلمتا المرور غير متطابقتين');
    }
    setBusy(true);
    try {
      if (firstTime) await teacherAuth.setLocalPassword(pass);
      else await teacherAuth.signIn(email, pass.trim());
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page className="pt-10">
      <form onSubmit={submit} className="card mx-auto max-w-md p-8">
        <div className="text-center">
          <Mascot size={110} mood="think" className="mx-auto" />
          <h1 className="mt-2 font-display text-2xl font-extrabold text-emerald-800 dark:text-gold-200">لوحة تحكم المعلمة 🔐</h1>
          <p className="mt-1 text-sm font-bold text-emerald-700/70 dark:text-emerald-200/70">
            {firstTime ? 'أول دخول: عيّني كلمة مرور لحماية اللوحة على هذا الجهاز' : 'هذه الصفحة خاصة بالمعلمة'}
          </p>
        </div>
        <div className="mt-6 space-y-4">
          {isCloud && (
            <div>
              <label className="label" htmlFor="em">البريد الإلكتروني</label>
              <input id="em" type="email" dir="ltr" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
            </div>
          )}
          <div>
            <label className="label" htmlFor="pw">كلمة المرور</label>
            <input id="pw" type="password" dir="ltr" className="input" value={pass} onChange={(e) => setPass(e.target.value)} required autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete={firstTime ? 'new-password' : 'current-password'} />
          </div>
          {firstTime && (
            <div>
              <label className="label" htmlFor="pw2">تأكيد كلمة المرور</label>
              <input id="pw2" type="password" dir="ltr" className="input" value={pass2} onChange={(e) => setPass2(e.target.value)} required autoComplete="new-password" />
            </div>
          )}
          {err && <p className="rounded-xl bg-rosy-200/60 px-3 py-2 font-bold text-rosy-500">{err}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? '…' : firstTime ? 'حفظ والدخول' : 'دخول'}</button>
        </div>
      </form>
    </Page>
  );
}

export default function Teacher() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<TabId>('results');
  const toast = useToast();

  useEffect(() => {
    teacherAuth.isSignedIn().then(setAuthed, () => setAuthed(false));
  }, []);

  if (authed === null) return null;
  if (!authed) return <Login onDone={() => setAuthed(true)} />;

  return (
    <Page className="pt-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-emerald-800 dark:text-gold-200">لوحة تحكم المعلمة</h1>
          <p className="text-sm font-bold text-emerald-700/70 dark:text-emerald-200/70">
            {isCloud ? '☁️ متصلة بقاعدة البيانات: النتائج تصل من جميع الأجهزة' : '💾 الوضع المحلي: البيانات محفوظة على هذا الجهاز فقط'}
          </p>
        </div>
        <button
          className="btn-ghost py-2 text-sm"
          onClick={async () => {
            await teacherAuth.signOut();
            setAuthed(false);
          }}
        >
          تسجيل الخروج
        </button>
      </div>
      <nav className="mb-6 flex gap-2 overflow-x-auto pb-1" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-2xl px-4 py-2.5 font-display text-sm font-bold transition ${
              tab === t.id ? 'bg-emerald-700 text-gold-200 shadow-soft' : 'bg-white/70 text-emerald-800 hover:bg-white dark:bg-emerald-900 dark:text-emerald-100'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </nav>
      {tab === 'results' && <ResultsTab toast={toast.show} />}
      {tab === 'settings' && <SettingsTab toast={toast.show} />}
      {tab === 'students' && <StudentsTab toast={toast.show} />}
      {tab === 'questions' && <QuestionsTab toast={toast.show} />}
      {tab === 'reset' && <ResetTab toast={toast.show} />}
      {toast.node}
    </Page>
  );
}

export type Toast = (text: string, tone?: 'ok' | 'err') => void;
