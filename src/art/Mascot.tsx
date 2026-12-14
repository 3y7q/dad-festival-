import { motion } from 'framer-motion';

export type Mood = 'happy' | 'cheer' | 'think' | 'wave';

/**
 * «ضادي» – شخصية مستوحاة من حرف الضاد:
 * سنّ الضاد (الحلقة) هو الوجه، والذيل المقوّس هو الذراع/الجسد، والنقطة تاج ذهبي.
 */
export function Mascot({ size = 160, mood = 'happy', className = '' }: { size?: number; mood?: Mood; className?: string }) {
  const bob = { y: [0, -6, 0], transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' as const } };
  return (
    <motion.svg
      viewBox="0 0 220 200"
      width={size}
      height={(size * 200) / 220}
      className={className}
      animate={bob}
      aria-label="ضادي، صديقة رحلتك"
      role="img"
    >
      <defs>
        <linearGradient id="m-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38ab83" />
          <stop offset="1" stopColor="#0b5e47" />
        </linearGradient>
        <linearGradient id="m-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f9efcb" />
          <stop offset=".5" stopColor="#e9c45a" />
          <stop offset="1" stopColor="#c99222" />
        </linearGradient>
        <radialGradient id="m-cheek">
          <stop offset="0" stopColor="#f7a8c6" stopOpacity=".9" />
          <stop offset="1" stopColor="#f7a8c6" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* ظل */}
      <ellipse cx="110" cy="190" rx="70" ry="7" fill="#052219" opacity=".15" />
      {/* حدّ عاجي يبرز الشخصية على الخلفيات الداكنة */}
      <path d="M120 118 C 120 170, 30 178, 22 128 C 20 112, 30 102, 40 104" fill="none" stroke="#fdf8ea" strokeWidth="34" strokeLinecap="round" opacity=".9" />
      <path d="M110 120 C 96 120, 92 96, 112 80 C 132 64, 178 58, 196 78 C 212 96, 196 122, 160 122 Z" fill="none" stroke="#fdf8ea" strokeWidth="9" strokeLinejoin="round" opacity=".9" />
      {/* الذيل (بطن الضاد) */}
      <path
        d="M120 118 C 120 170, 30 178, 22 128 C 20 112, 30 102, 40 104"
        fill="none"
        stroke="url(#m-body)"
        strokeWidth="26"
        strokeLinecap="round"
      />
      <path d="M120 118 C 120 170, 30 178, 22 128" fill="none" stroke="#6cc8a5" strokeWidth="6" strokeLinecap="round" opacity=".5" />
      {/* يد تلوّح في نهاية الذيل */}
      <motion.g
        style={{ originX: '40px', originY: '104px' }}
        animate={mood === 'wave' || mood === 'cheer' ? { rotate: [0, -18, 8, -18, 0] } : { rotate: 0 }}
        transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 0.6 }}
      >
        <circle cx="40" cy="100" r="13" fill="#fdf8ea" stroke="#0b5e47" strokeWidth="3" />
      </motion.g>
      {/* الحلقة/الوجه */}
      <path
        d="M110 120 C 96 120, 92 96, 112 80 C 132 64, 178 58, 196 78 C 212 96, 196 122, 160 122 Z"
        fill="url(#m-body)"
        stroke="#0a3d31"
        strokeWidth="3"
      />
      <path d="M118 88 C 136 72, 170 68, 186 80" fill="none" stroke="#a3dfc6" strokeWidth="5" strokeLinecap="round" opacity=".6" />
      {/* زخرفة على الخد */}
      <circle cx="130" cy="106" r="9" fill="url(#m-cheek)" />
      <circle cx="186" cy="104" r="9" fill="url(#m-cheek)" />
      {/* العينان */}
      {mood === 'happy' || mood === 'cheer' ? (
        <>
          <path d="M140 94 q 7 -9 14 0" fill="none" stroke="#052219" strokeWidth="4" strokeLinecap="round" />
          <path d="M166 92 q 7 -9 14 0" fill="none" stroke="#052219" strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="147" cy="93" rx="6" ry="7.5" fill="#052219" />
          <ellipse cx="173" cy="91" rx="6" ry="7.5" fill="#052219" />
          <circle cx="149" cy="90" r="2.2" fill="#fff" />
          <circle cx="175" cy="88" r="2.2" fill="#fff" />
        </>
      )}
      {/* الفم */}
      {mood === 'think' ? (
        <path d="M152 110 q 8 -3 14 1" fill="none" stroke="#052219" strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <path d="M148 106 q 12 14 24 -1 z" fill="#7a1f3d" stroke="#052219" strokeWidth="2.5" strokeLinejoin="round" />
      )}
      {/* التاج (نقطة الضاد) */}
      <motion.g animate={{ rotate: [-4, 4, -4] }} transition={{ duration: 3, repeat: Infinity }} style={{ originX: '160px', originY: '50px' }}>
        <path d="M140 56 L146 34 L156 48 L163 28 L170 48 L180 34 L184 56 Z" fill="url(#m-gold)" stroke="#875318" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="163" cy="28" r="4" fill="#e4528a" />
        <circle cx="162" cy="50" r="3" fill="#1a9d99" />
      </motion.g>
      {mood === 'cheer' && (
        <g fill="#e9c45a">
          <path d="M60 30 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" />
          <path d="M205 40 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" />
        </g>
      )}
    </motion.svg>
  );
}
