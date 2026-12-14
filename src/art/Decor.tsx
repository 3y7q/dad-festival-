import { motion } from 'framer-motion';

/** نجمة ثمانية (رُبع الزخرفة الإسلامية) */
export function Star8({ size = 24, className = '', fill = 'currentColor' }: { size?: number; className?: string; fill?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden>
      <path d="M12 0l3.2 4.3 5.3-.8-.8 5.3L24 12l-4.3 3.2.8 5.3-5.3-.8L12 24l-3.2-4.3-5.3.8.8-5.3L0 12l4.3-3.2-.8-5.3 5.3.8z" fill={fill} />
    </svg>
  );
}

/** وردة زخرفية (مندالا) أصلية بأسلوب الزخارف العربية */
export function Rosette({ size = 320, className = '', spin = true }: { size?: number; className?: string; spin?: boolean }) {
  const petals = Array.from({ length: 12 });
  return (
    <motion.svg
      viewBox="-100 -100 200 200"
      width={size}
      height={size}
      className={className}
      aria-hidden
      animate={spin ? { rotate: 360 } : undefined}
      transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}
    >
      {petals.map((_, i) => (
        <g key={i} transform={`rotate(${i * 30})`}>
          <path d="M0 -96 C 22 -80, 22 -52, 0 -40 C -22 -52, -22 -80, 0 -96Z" fill="#e9c45a" opacity=".9" />
          <path d="M0 -88 C 13 -77, 13 -58, 0 -48 C -13 -58, -13 -77, 0 -88Z" fill="#fdf8ea" />
          <path d="M0 -80 L0 -54" stroke="#1a9d99" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
      {petals.map((_, i) => (
        <g key={'b' + i} transform={`rotate(${i * 30 + 15})`}>
          <path d="M0 -62 C 12 -52, 12 -38, 0 -30 C -12 -38, -12 -52, 0 -62Z" fill="#38ab83" />
          <circle cx="0" cy="-70" r="4" fill="#c99222" />
        </g>
      ))}
      <circle r="32" fill="#0b5e47" stroke="#e9c45a" strokeWidth="4" />
      <path d="M0 -24l6 9 10-2-2 10 9 7-9 6 2 10-10-2-6 9-6-9-10 2 2-10-9-6 9-7-2-10 10 2z" fill="#e9c45a" />
      <circle r="7" fill="#fdf8ea" />
    </motion.svg>
  );
}

/** إطار زخرفي ذهبي لزوايا البطاقات والشهادة */
export function CornerOrnament({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path d="M4 96 V30 Q4 4 30 4 H96" fill="none" stroke="#c99222" strokeWidth="3" />
      <path d="M14 96 V36 Q14 14 36 14 H96" fill="none" stroke="#1a9d99" strokeWidth="1.5" />
      <path d="M22 40 q 0 -18 18 -18 q -6 8 0 16 q -10 -6 -18 2z" fill="#e9c45a" />
      <circle cx="30" cy="30" r="3" fill="#0b5e47" />
    </svg>
  );
}

/** فانوس رمضاني/عربي متدلٍّ للزينة */
export function Lantern({ className = '', delay = 0 }: { className?: string; delay?: number }) {
  return (
    <motion.svg
      viewBox="0 0 40 110"
      className={className}
      aria-hidden
      style={{ originX: '20px', originY: '0px' }}
      animate={{ rotate: [-4, 4, -4] }}
      transition={{ duration: 4, repeat: Infinity, delay, ease: 'easeInOut' }}
    >
      <line x1="20" y1="0" x2="20" y2="34" stroke="#c99222" strokeWidth="1.5" />
      <path d="M12 34 h16 l-3 6 h-10z" fill="#c99222" />
      <path d="M10 40 h20 q6 18 0 36 h-20 q-6 -18 0 -36z" fill="#e9c45a" stroke="#875318" strokeWidth="1.5" />
      <path d="M15 44 q-3 14 0 28 M25 44 q3 14 0 28 M20 42 v32" stroke="#875318" strokeWidth="1" fill="none" />
      <ellipse cx="20" cy="58" rx="6" ry="10" fill="#fff6c9" opacity=".75" />
      <path d="M12 76 h16 l-4 6 h-8z" fill="#c99222" />
      <circle cx="20" cy="86" r="2.5" fill="#c99222" />
    </motion.svg>
  );
}

/** طالبتان سعوديتان بالزي المدرسي الوردي */
export function Students({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 220" className={className} role="img" aria-label="طالبتان بالزي المدرسي">
      <defs>
        <linearGradient id="dress" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7a8c6" />
          <stop offset="1" stopColor="#e4528a" />
        </linearGradient>
      </defs>
      <ellipse cx="130" cy="212" rx="110" ry="7" fill="#052219" opacity=".12" />
      {/* الطالبة الأولى: بحجاب أبيض تحمل كتابًا */}
      <g>
        <path d="M58 120 q-14 40 -20 88 h80 q-6 -48 -20 -88z" fill="url(#dress)" />
        <path d="M66 118 h36 v18 h-36z" fill="#fff" />
        <path d="M70 120 l14 26 l14 -26" fill="none" stroke="#e4528a" strokeWidth="5" />
        <rect x="48" y="196" width="14" height="10" rx="4" fill="#3b2a2a" />
        <rect x="94" y="196" width="14" height="10" rx="4" fill="#3b2a2a" />
        <ellipse cx="84" cy="82" rx="32" ry="36" fill="#fff" stroke="#e5e7eb" strokeWidth="2" />
        <ellipse cx="84" cy="86" rx="21" ry="23" fill="#f3c9a5" />
        <circle cx="77" cy="85" r="2.8" fill="#2b1b17" />
        <circle cx="91" cy="85" r="2.8" fill="#2b1b17" />
        <path d="M78 96 q6 6 12 0" fill="none" stroke="#a2453d" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="71" cy="93" r="4" fill="#f7a8c6" opacity=".6" />
        <circle cx="97" cy="93" r="4" fill="#f7a8c6" opacity=".6" />
        {/* كتاب */}
        <g transform="rotate(-8 112 150)">
          <rect x="96" y="138" width="34" height="26" rx="3" fill="#0b5e47" />
          <rect x="99" y="141" width="28" height="20" rx="2" fill="#fdf8ea" />
          <text x="113" y="156" textAnchor="middle" fontSize="12" fill="#0b5e47" fontFamily="Cairo">ض</text>
        </g>
        <circle cx="104" cy="160" r="7" fill="#f3c9a5" />
      </g>
      {/* الطالبة الثانية: بضفيرتين وشريطة وردية ترفع يدها */}
      <g>
        <path d="M162 124 q-14 40 -18 84 h78 q-4 -44 -18 -84z" fill="url(#dress)" />
        <path d="M168 122 h36 v18 h-36z" fill="#fff" />
        <path d="M172 124 l14 26 l14 -26" fill="none" stroke="#e4528a" strokeWidth="5" />
        <rect x="152" y="196" width="14" height="10" rx="4" fill="#3b2a2a" />
        <rect x="200" y="196" width="14" height="10" rx="4" fill="#3b2a2a" />
        {/* ذراع مرفوعة */}
        <path d="M204 134 q22 -20 22 -52" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" />
        <circle cx="226" cy="78" r="8" fill="#e8b48f" />
        {/* شعر */}
        <path d="M156 88 q-6 40 -4 58" stroke="#2b1b17" strokeWidth="10" strokeLinecap="round" fill="none" />
        <path d="M216 88 q6 40 4 58" stroke="#2b1b17" strokeWidth="10" strokeLinecap="round" fill="none" />
        <circle cx="152" cy="148" r="6" fill="#e4528a" />
        <circle cx="220" cy="148" r="6" fill="#e4528a" />
        <ellipse cx="186" cy="86" rx="31" ry="34" fill="#2b1b17" />
        <ellipse cx="186" cy="92" rx="22" ry="24" fill="#e8b48f" />
        <path d="M164 80 q22 -22 44 0 q-10 -6 -22 -4 q-12 -2 -22 4z" fill="#2b1b17" />
        <path d="M200 56 l12 -8 l-2 14z M200 56 l-12 -8 l2 14z" fill="#e4528a" />
        <circle cx="200" cy="57" r="4" fill="#f7a8c6" />
        <circle cx="179" cy="92" r="2.8" fill="#2b1b17" />
        <circle cx="193" cy="92" r="2.8" fill="#2b1b17" />
        <path d="M179 102 q7 8 14 0" fill="#a2453d" />
        <circle cx="172" cy="100" r="4" fill="#f7a8c6" opacity=".6" />
        <circle cx="200" cy="100" r="4" fill="#f7a8c6" opacity=".6" />
      </g>
    </svg>
  );
}
