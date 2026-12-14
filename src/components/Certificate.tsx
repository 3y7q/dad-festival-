import { forwardRef } from 'react';
import { CornerOrnament, Rosette, Star8 } from '../art/Decor';
import { gradeLabel } from '../data/stations';
import type { Settings } from '../lib/types';
import { toArabicDigits } from './ui';

export interface CertData {
  name: string;
  grade: number;
  points: number;
  stars: number;
  date: string;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const g = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  let h = '';
  try {
    h = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  } catch {
    /* المتصفح لا يدعم التقويم الهجري */
  }
  return h ? `${h} – الموافق ${g}` : g;
}

/** شهادة الإنجاز – تصميم أفقي A4 (1123×794) */
export const Certificate = forwardRef<HTMLDivElement, { data: CertData; settings: Settings }>(function Certificate({ data, settings: s }, ref) {
  return (
    <div
      ref={ref}
      dir="rtl"
      className="relative overflow-hidden bg-[#fffdf7] font-body text-emerald-950"
      style={{ width: 1123, height: 794 }}
    >
      {/* الخلفية والإطار */}
      <div className="bg-arabesque absolute inset-0 opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-gold-100/60" />
      <div className="absolute inset-[22px] rounded-[18px] border-[3px] border-gold-500" />
      <div className="absolute inset-[32px] rounded-[14px] border border-teal-500/70" />
      <CornerOrnament className="absolute right-[18px] top-[18px] h-28 w-28 -scale-x-100" />
      <CornerOrnament className="absolute left-[18px] top-[18px] h-28 w-28" />
      <CornerOrnament className="absolute bottom-[18px] right-[18px] h-28 w-28 -scale-100" />
      <CornerOrnament className="absolute bottom-[18px] left-[18px] h-28 w-28 -scale-y-100" />
      {/* مثلثات ركنية بألوان الهوية */}
      <div className="absolute left-0 top-0 h-[180px] w-[180px] bg-gradient-to-br from-emerald-700 to-teal-500" style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }} />
      <div className="absolute left-0 top-0 h-[215px] w-[215px] bg-gold-400" style={{ clipPath: 'polygon(100% 0, 92% 0, 0 92%, 0 100%)' }} />
      <div className="absolute bottom-0 right-0 h-[180px] w-[180px] bg-gradient-to-tl from-emerald-700 to-teal-500" style={{ clipPath: 'polygon(100% 100%, 100% 0, 0 100%)' }} />
      <div className="absolute bottom-0 right-0 h-[215px] w-[215px] bg-gold-400" style={{ clipPath: 'polygon(0 100%, 8% 100%, 100% 8%, 100% 0)' }} />
      <Rosette size={260} spin={false} className="absolute -bottom-28 left-1/2 -translate-x-1/2 opacity-15" />

      <div className="relative flex h-full flex-col items-center px-36 pt-14 text-center">
        {/* الترويسة */}
        <div className="flex w-full items-start justify-between">
          <div className="text-right text-[15px] font-bold leading-7 text-emerald-800">
            <div>{s.festivalTitle}</div>
            <div>{s.schoolName}</div>
          </div>
          {s.logo ? (
            <img src={s.logo} alt="" className="h-20 w-20 object-contain" />
          ) : (
            <div className="grid h-20 w-20 place-items-center rounded-2xl bg-emerald-700 text-gold-300"><Star8 size={50} /></div>
          )}
          <div className="text-left text-[15px] font-bold leading-7 text-emerald-800">
            <div>{s.occasion.split('–')[0].trim()}</div>
            <div>{s.slogan}</div>
          </div>
        </div>

        <h1 className="mt-2 font-display text-[64px] font-extrabold leading-tight" style={{ color: '#b07d1c', textShadow: '0 2px 0 #f2dc93' }}>
          شهادة إنجاز
        </h1>
        <p className="mt-1 text-[22px] font-bold text-emerald-800">
          تتقدم إدارة {s.schoolName} بأجمل التهاني وأطيب الأمنيات
        </p>
        <p className="mt-3 text-[22px] font-bold text-emerald-900">للطالبة المتميزة</p>
        <div className="mt-1 min-w-[420px] border-b-2 border-dotted border-gold-500 px-8 pb-1 font-display text-[46px] font-extrabold text-teal-600">
          {data.name}
        </div>
        <p className="mt-2 text-[18px] font-bold text-emerald-800/80">{gradeLabel(data.grade)}</p>
        <p className="mt-3 max-w-[780px] text-[21px] font-bold leading-[1.9] text-emerald-900">
          لإتمامها رحلة «{s.festivalTitle}» بنجاح وتميّز احتفاءً باليوم العالمي للغة العربية، واستحقاقها لقب
        </p>
        <div className="mt-1 rounded-full bg-gradient-to-l from-emerald-700 to-emerald-600 px-10 py-2 font-display text-[34px] font-extrabold text-gold-200 shadow-soft">
          👑 {s.certificateTitle}
        </div>
        <div className="mt-4 flex items-center gap-8 text-[20px] font-extrabold text-emerald-800">
          <span>⭐ {toArabicDigits(data.points)} نقطة</span>
          <span className="h-6 w-px bg-gold-500" />
          <span>🌟 {toArabicDigits(data.stars)} نجمة</span>
          <span className="h-6 w-px bg-gold-500" />
          <span className="text-[16px]">{formatDate(data.date)}</span>
        </div>
        <p className="mt-2 text-[17px] font-bold text-emerald-700">سائلين الله لها مزيدًا من التفوق والنجاح</p>

        {/* التوقيعات */}
        <div className="absolute bottom-[58px] left-40 right-40 flex justify-between text-[17px] font-bold text-emerald-800">
          <div className="text-center">
            <div>المعلمة</div>
            <div className="mt-1 font-display text-[20px] text-teal-600">{s.teacherName}</div>
          </div>
          <div className="text-center">
            <div>مديرة المدرسة</div>
            <div className="mt-1 font-display text-[20px] text-teal-600">{s.principalName}</div>
          </div>
        </div>
      </div>
    </div>
  );
});

/** تحويل الشهادة إلى PDF/صورة (تحميل كسول للمكتبات) */
export async function certificateToPng(node: HTMLElement) {
  const { toPng } = await import('html-to-image');
  await document.fonts.ready;
  return toPng(node, { pixelRatio: 2, cacheBust: true, width: 1123, height: 794, style: { transform: 'none' } });
}

export async function certificateToPdf(node: HTMLElement): Promise<Blob> {
  const { toJpeg } = await import('html-to-image');
  await document.fonts.ready;
  const jpg = await toJpeg(node, { pixelRatio: 2, quality: 0.92, backgroundColor: '#fffdf7', width: 1123, height: 794, style: { transform: 'none' } });
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [1123, 794], hotfixes: ['px_scaling'] });
  pdf.addImage(jpg, 'JPEG', 0, 0, 1123, 794);
  return pdf.output('blob');
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 4000);
}

/** حاوية تعرض الشهادة مصغّرة بحسب عرض الشاشة */
export function ScaledCert({ children, width }: { children: React.ReactNode; width: number }) {
  const scale = Math.min(1, width / 1123);
  return (
    <div style={{ width: 1123 * scale, height: 794 * scale }} className="mx-auto overflow-hidden rounded-2xl shadow-soft">
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'top right', width: 1123, height: 794 }}>{children}</div>
    </div>
  );
}
