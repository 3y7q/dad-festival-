import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Mascot } from '../art/Mascot';
import { Certificate, ScaledCert, certificateToPdf, certificateToPng, downloadBlob, type CertData } from '../components/Certificate';
import { Page, celebrate, useToast } from '../components/ui';
import { journeyComplete, totals } from '../lib/progress';
import { useStore } from '../lib/store';
import type { Settings } from '../lib/types';

export function useWidth(ref: React.RefObject<HTMLElement>) {
  const [w, setW] = useState(900);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

export function CertificateActions({ data, settings, share = true }: { data: CertData; settings: Settings; share?: boolean }) {
  const node = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box);
  const [busy, setBusy] = useState<string | null>(null);
  const [printImg, setPrintImg] = useState<string | null>(null);
  const toast = useToast();
  const fileBase = `شهادة-${data.name.replace(/\s+/g, '-')}`;

  const run = async (label: string, fn: () => Promise<void>) => {
    if (!node.current) return;
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      console.error(e);
      toast.show('تعذّر إنشاء الملف، حاولي مرة أخرى', 'err');
    } finally {
      setBusy(null);
    }
  };

  const pdf = () => run('pdf', async () => downloadBlob(await certificateToPdf(node.current!), `${fileBase}.pdf`));
  const png = () =>
    run('png', async () => {
      const url = await certificateToPng(node.current!);
      downloadBlob(await (await fetch(url)).blob(), `${fileBase}.png`);
    });
  const print = () =>
    run('print', async () => {
      setPrintImg(await certificateToPng(node.current!));
      await new Promise((r) => setTimeout(r, 300));
      window.print();
    });
  const doShare = () =>
    run('share', async () => {
      const blob = await certificateToPdf(node.current!);
      const file = new File([blob], `${fileBase}.pdf`, { type: 'application/pdf' });
      const payload = { title: 'شهادة إنجاز – ' + settings.festivalTitle, text: `${data.name} أصبحت ${settings.certificateTitle} 👑`, files: [file] };
      if (navigator.canShare?.(payload)) await navigator.share(payload).catch(() => undefined);
      else {
        downloadBlob(blob, file.name);
        toast.show('المشاركة غير مدعومة في هذا المتصفح، فحُفظت الشهادة PDF');
      }
    });

  return (
    <div ref={box}>
      <ScaledCert width={width}>
        <Certificate ref={node} data={data} settings={settings} />
      </ScaledCert>
      <div className="mt-5 flex flex-wrap justify-center gap-3 print:hidden">
        <button className="btn-gold" onClick={pdf} disabled={!!busy}>{busy === 'pdf' ? '…جارٍ التحضير' : '⬇️ حفظ PDF'}</button>
        <button className="btn-primary" onClick={print} disabled={!!busy}>{busy === 'print' ? '…' : '🖨️ طباعة'}</button>
        <button className="btn-ghost" onClick={png} disabled={!!busy}>🖼️ حفظ صورة</button>
        {share && <button className="btn-ghost" onClick={doShare} disabled={!!busy}>📤 مشاركة</button>}
      </div>
      {printImg && <img src={printImg} alt="" className="print-area hidden w-full print:block" />}
      {toast.node}
    </div>
  );
}

export default function CertificatePage() {
  const { profile, config } = useStore();
  useEffect(() => {
    if (profile && journeyComplete(profile, config.settings)) celebrate(true);
  }, [profile, config.settings]);
  if (!profile) return <Navigate to="/" replace />;
  const s = config.settings;
  if (!journeyComplete(profile, s)) {
    return (
      <Page className="pt-10 text-center">
        <Mascot size={140} mood="think" className="mx-auto" />
        <h1 className="mt-4 font-display text-2xl font-extrabold text-emerald-800 dark:text-gold-200">أكملي جميع المحطات لتحصلي على شهادتكِ 📜</h1>
        <Link to="/map" className="btn-primary mt-6">العودة إلى الخريطة</Link>
      </Page>
    );
  }
  const t = totals(profile);
  return (
    <Page className="pt-6">
      <h1 className="mb-5 text-center font-display text-3xl font-extrabold text-emerald-800 dark:text-gold-200">👑 شهادتكِ يا {s.certificateTitle}</h1>
      <CertificateActions
        settings={s}
        data={{ name: profile.name, grade: profile.grade, points: profile.points, stars: t.stars, date: profile.finishedAt ?? new Date().toISOString() }}
      />
      <div className="mt-6 text-center print:hidden">
        <Link to="/map" className="btn-ghost">→ العودة إلى الخريطة</Link>
      </div>
    </Page>
  );
}
