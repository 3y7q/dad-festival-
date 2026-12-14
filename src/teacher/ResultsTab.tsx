import { useCallback, useEffect, useMemo, useState } from 'react';
import { downloadBlob } from '../components/Certificate';
import { Modal, ProgressBar, Stars } from '../components/ui';
import { GRADE_NAMES, STATIONS, gradeLabel } from '../data/stations';
import { deleteResult, fetchResults, getRoster, type RosterEntry } from '../lib/backend';
import { BADGES, enabledStations } from '../lib/progress';
import { useStore } from '../lib/store';
import type { ResultRow } from '../lib/types';
import { CertificateActions } from '../pages/CertificatePage';
import type { Toast } from './Teacher';

const pct = (c: number, t: number) => (t ? Math.round((c / t) * 100) : 0);

export function ResultsTab({ toast }: { toast: Toast }) {
  const { config } = useStore();
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [grade, setGrade] = useState<number | 0>(0);
  const [q, setQ] = useState('');
  const [cert, setCert] = useState<ResultRow | null>(null);
  const [detail, setDetail] = useState<ResultRow | null>(null);
  const stations = enabledStations(config.settings);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, ro] = await Promise.all([fetchResults(), getRoster().catch(() => [])]);
      setRows(r);
      setRoster(ro);
    } catch (e) {
      toast((e as Error).message, 'err');
    } finally {
      setLoading(false);
    }
  }, [toast]);
  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () =>
      rows
        .filter((r) => (grade ? r.grade === grade : true))
        .filter((r) => (q ? r.name.includes(q.trim()) : true))
        .sort((a, b) => b.points - a.points || b.stars - a.stars || a.name.localeCompare(b.name, 'ar')),
    [rows, grade, q],
  );

  const stats = useMemo(() => {
    const correct = filtered.reduce((a, r) => a + r.correct, 0);
    const total = filtered.reduce((a, r) => a + r.total, 0);
    const finished = filtered.filter((r) => r.finishedAt).length;
    const perStation = STATIONS.map((s) => {
      let c = 0, t = 0, n = 0;
      for (const r of filtered) {
        const p = r.stations[s.id];
        if (p?.completed) {
          c += p.correct;
          t += p.total;
          n++;
        }
      }
      return { s, acc: pct(c, t), n };
    });
    return { correct, total, finished, perStation };
  }, [filtered]);

  const notStarted = useMemo(() => {
    const started = new Set(rows.map((r) => `${r.name}|${r.grade}`));
    return roster.filter((r) => (grade ? r.grade === grade : true) && !started.has(`${r.name}|${r.grade}`));
  }, [rows, roster, grade]);

  const header = ['الترتيب', 'اسم الطالبة', 'الصف', 'المستوى', 'النقاط', 'النجوم', 'المحطات المكتملة', 'الإجابات الصحيحة', 'عدد الأسئلة', 'نسبة الإجابات الصحيحة %', 'أنهت الرحلة', 'الشارات', ...STATIONS.map((s) => `نجوم: ${s.title}`)];
  const toRow = (r: ResultRow, i: number) => [
    i + 1,
    r.name,
    `الصف ${GRADE_NAMES[r.grade]}`,
    r.level === 1 ? 'الأول' : 'الثاني',
    r.points,
    r.stars,
    r.completedStations,
    r.correct,
    r.total,
    pct(r.correct, r.total),
    r.finishedAt ? 'نعم' : 'لا',
    r.badges.map((b) => BADGES.find((x) => x.id === b)?.title ?? b).join('، '),
    ...STATIONS.map((s) => r.stations[s.id]?.stars ?? 0),
  ];

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [header, ...filtered.map(toRow)].map((r) => r.map(esc).join(',')).join('\r\n');
    downloadBlob(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), 'نتائج-مهرجان-الضاد.csv');
  };
  const exportXlsx = async () => {
    const { default: writeXlsxFile } = await import('write-excel-file/browser');
    const head = header.map((h) => ({ value: h, fontWeight: 'bold' as const, backgroundColor: '#d0efe2' }));
    const data = filtered.map((r, i) => toRow(r, i).map((v) => ({ value: v as string | number, type: typeof v === 'number' ? Number : String }))) as never[];
    const blob = await writeXlsxFile([head, ...data] as never, { rightToLeft: true, sheet: 'النتائج', columns: header.map((_, i) => ({ width: i === 1 ? 26 : i === 11 ? 40 : 14 })) }).toBlob();
    downloadBlob(blob, 'نتائج-مهرجان-الضاد.xlsx');
  };

  return (
    <div className="space-y-6">
      {/* بطاقات الإحصاء */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { l: 'طالبات بدأن الرحلة', v: filtered.length, i: '👧' },
          { l: 'أنهين الرحلة', v: stats.finished, i: '👑' },
          { l: 'نسبة الإجابات الصحيحة', v: `${pct(stats.correct, stats.total)}%`, i: '✅' },
          { l: 'لم يبدأن بعد (من القائمة)', v: notStarted.length, i: '⏳' },
        ].map((c) => (
          <div key={c.l} className="card p-4 text-center">
            <div className="text-2xl">{c.i}</div>
            <div className="font-display text-3xl font-extrabold text-emerald-700 dark:text-gold-300">{c.v}</div>
            <div className="text-xs font-bold opacity-70">{c.l}</div>
          </div>
        ))}
      </div>

      {/* أدوات */}
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <select className="input w-auto" value={grade} onChange={(e) => setGrade(+e.target.value)}>
          <option value={0}>كل الصفوف</option>
          {[1, 2, 3, 4, 5, 6].map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}
        </select>
        <input className="input w-auto flex-1" placeholder="🔎 ابحثي باسم الطالبة" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-ghost py-2" onClick={load}>🔄 تحديث</button>
        <button className="btn-primary py-2" onClick={exportXlsx} disabled={!filtered.length}>📗 تصدير Excel</button>
        <button className="btn-ghost py-2" onClick={exportCsv} disabled={!filtered.length}>📄 تصدير CSV</button>
      </div>

      {/* الترتيب */}
      <section className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-right">
            <thead className="bg-emerald-700 font-display text-sm text-gold-100">
              <tr>
                {['#', 'الطالبة', 'الصف', 'النقاط', 'النجوم', 'المحطات', 'الدقة', 'الحالة', ''].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={9} className="p-6 text-center">…جارٍ التحميل</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan={9} className="p-6 text-center opacity-70">لا توجد نتائج بعد</td></tr>}
              {filtered.map((r, i) => (
                <tr key={r.id} className="border-b border-gold-100 odd:bg-white/50 dark:border-emerald-800 dark:odd:bg-emerald-950/30">
                  <td className="px-3 py-2.5 font-display font-extrabold">{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
                  <td className="px-3 py-2.5 font-bold">{r.name}</td>
                  <td className="px-3 py-2.5 text-sm">{GRADE_NAMES[r.grade]}</td>
                  <td className="px-3 py-2.5 font-display font-extrabold text-gold-700 dark:text-gold-300">{r.points}</td>
                  <td className="px-3 py-2.5">🌟 {r.stars}</td>
                  <td className="px-3 py-2.5 text-sm">{r.completedStations}/{stations.length}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2"><span className="w-10 text-sm">{pct(r.correct, r.total)}%</span><ProgressBar value={r.total ? r.correct / r.total : 0} className="!h-2 w-20" /></div>
                  </td>
                  <td className="px-3 py-2.5 text-sm">{r.finishedAt ? '👑 أنهت' : '🚶 في الطريق'}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1">
                      <button className="rounded-lg px-2 py-1 text-sm hover:bg-gold-100 dark:hover:bg-emerald-800" onClick={() => setDetail(r)} title="التفاصيل">🔍</button>
                      <button className="rounded-lg px-2 py-1 text-sm hover:bg-gold-100 dark:hover:bg-emerald-800" onClick={() => setCert(r)} title="طباعة الشهادة">📜</button>
                      <button
                        className="rounded-lg px-2 py-1 text-sm hover:bg-rosy-200/50"
                        title="حذف"
                        onClick={async () => {
                          if (!confirm(`حذف نتيجة ${r.name}؟`)) return;
                          await deleteResult(r.id).catch((e) => toast(e.message, 'err'));
                          void load();
                        }}
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* أداء المحطات */}
      <section className="card p-6">
        <h2 className="mb-4 font-display text-xl font-extrabold">📈 نسبة الإجابات الصحيحة في كل محطة</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {stats.perStation.map(({ s, acc, n }) => (
            <div key={s.id} className="flex items-center gap-3">
              <span className="w-44 text-sm font-bold">{s.icon} {s.title}</span>
              <ProgressBar value={acc / 100} className="flex-1" />
              <span className="w-24 text-left text-sm font-bold">{n ? `${acc}% (${n})` : '—'}</span>
            </div>
          ))}
        </div>
      </section>

      {notStarted.length > 0 && (
        <section className="card p-6">
          <h2 className="mb-3 font-display text-xl font-extrabold">⏳ طالبات لم يبدأن الرحلة بعد</h2>
          <div className="flex flex-wrap gap-2">
            {notStarted.map((r) => <span key={r.name + r.grade} className="chip">{r.name} · {GRADE_NAMES[r.grade]}</span>)}
          </div>
          <p className="mt-2 text-xs opacity-60">تُطابق الأسماء حرفيًا مع ما تكتبه الطالبة في صفحة البداية.</p>
        </section>
      )}

      <Modal open={!!detail} onClose={() => setDetail(null)} wide>
        {detail && (
          <div>
            <h3 className="font-display text-2xl font-extrabold">{detail.name} · {gradeLabel(detail.grade)}</h3>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {STATIONS.map((s) => {
                const p = detail.stations[s.id];
                return (
                  <div key={s.id} className="flex items-center justify-between rounded-2xl bg-white/70 px-4 py-2 dark:bg-emerald-950/40">
                    <span className="font-bold">{s.icon} {s.title}</span>
                    {p?.completed ? (
                      <span className="flex items-center gap-2 text-sm"><Stars n={p.stars} size={16} /> {p.correct}/{p.total} · {p.points} ن · {p.attempts} محاولة</span>
                    ) : (
                      <span className="text-sm opacity-60">لم تكتمل</span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {detail.badges.map((b) => {
                const x = BADGES.find((y) => y.id === b);
                return x ? <span key={b} className="chip">{x.icon} {x.title}</span> : null;
              })}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!cert} onClose={() => setCert(null)} wide>
        {cert && (
          <>
            {!cert.finishedAt && <p className="mb-3 rounded-xl bg-gold-100 p-2 text-center text-sm font-bold text-gold-800">تنبيه: لم تُنهِ الطالبة الرحلة كاملة بعد.</p>}
            <CertificateActions
              share={false}
              settings={config.settings}
              data={{ name: cert.name, grade: cert.grade, points: cert.points, stars: cert.stars, date: cert.finishedAt ?? new Date().toISOString() }}
            />
          </>
        )}
      </Modal>
    </div>
  );
}
