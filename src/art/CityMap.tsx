import type { StationId } from '../lib/types';

/** خريطة مدينة الضاد – رسم SVG أصلي بالكامل (1000×700) */

const W = 1000;
const H = 700;

export interface MapPoint {
  id: StationId;
  x: number; // %
  y: number; // %
}

function catmull(points: [number, number][]) {
  if (points.length < 2) return '';
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function Palm({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="2" rx="14" ry="4" fill="#5f381a" opacity=".18" />
      <path d="M0 0 q-4 -22 2 -44" stroke="#8a5a2b" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M0 -26 q-4 -10 2 -18" stroke="#6d4520" strokeWidth="1" fill="none" />
      {[-60, -20, 20, 60, 160, 200].map((r) => (
        <path key={r} d="M2 -44 q16 -10 30 4 q-14 -4 -30 -4z" fill="#2f8f5b" transform={`rotate(${r} 2 -44)`} />
      ))}
      <circle cx="2" cy="-42" r="3" fill="#a9711a" />
    </g>
  );
}

function House({ x, y, c = '#f2dc93' }: { x: number; y: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-14" y="-18" width="28" height="20" rx="2" fill={c} stroke="#a9711a" strokeWidth="1" />
      <rect x="-14" y="-22" width="28" height="5" fill="#e0ad35" />
      <rect x="-4" y="-10" width="8" height="12" rx="4" fill="#875318" />
      <rect x="-11" y="-15" width="5" height="5" fill="#147f7d" />
    </g>
  );
}

function Building({ id, x, y }: { id: StationId; x: number; y: number }) {
  const t = `translate(${x} ${y - 30})`;
  switch (id) {
    case 'trace': // بوابة الخط العربي
      return (
        <g transform={t}>
          <rect x="-46" y="-50" width="92" height="62" rx="4" fill="#f9efcb" stroke="#a9711a" strokeWidth="2" />
          <path d="M-22 12 v-30 a22 22 0 0 1 44 0 v30z" fill="#0b5e47" />
          <path d="M-16 12 v-26 a16 16 0 0 1 32 0 v26z" fill="#178f69" />
          <path d="M-46 -50 h92 l-8 -10 h-76z" fill="#e0ad35" />
          {[-38, -24, 24, 38].map((dx) => (
            <rect key={dx} x={dx - 3} y="-42" width="6" height="16" rx="3" fill="#1a9d99" />
          ))}
          <path d="M-8 -6 l14 -14 l4 4 l-14 14 z" fill="#e9c45a" />
        </g>
      );
    case 'hunter': // سوق الحروف
      return (
        <g transform={t}>
          <rect x="-44" y="-20" width="88" height="34" fill="#fdf8ea" stroke="#a9711a" strokeWidth="2" />
          <path d="M-52 -20 h104 l-12 -26 h-80z" fill="#e4528a" />
          {[-36, -12, 12, 36].map((dx) => (
            <path key={dx} d={`M${dx - 6} -20 l4 -26 h8 l4 26z`} fill="#fdf8ea" />
          ))}
          <rect x="-36" y="-6" width="20" height="16" rx="2" fill="#e9c45a" />
          <rect x="16" y="-6" width="20" height="16" rx="2" fill="#5fd0c9" />
          <text x="-26" y="7" textAnchor="middle" fontSize="12" fill="#0b5e47" fontWeight="700">ب</text>
          <text x="26" y="7" textAnchor="middle" fontSize="12" fill="#0b5e47" fontWeight="700">ع</text>
        </g>
      );
    case 'order': // برج الكلمات
      return (
        <g transform={t}>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={-30 + i * 4} y={-i * 20} width={60 - i * 8} height="20" rx="3"
              fill={['#e9c45a', '#38ab83', '#5fd0c9', '#f7a8c6'][i]} stroke="#875318" strokeWidth="1.5" />
          ))}
          <path d="M-12 -60 l12 -18 l12 18z" fill="#c99222" />
          <text x="0" y="14" textAnchor="middle" fontSize="13" fill="#0a3d31" fontWeight="800">ك ت ب</text>
        </g>
      );
    case 'number': // حديقة الأعداد
      return (
        <g transform={t}>
          <ellipse cx="0" cy="6" rx="56" ry="18" fill="#6cc8a5" />
          <ellipse cx="0" cy="2" rx="18" ry="7" fill="#5fd0c9" stroke="#fdf8ea" strokeWidth="3" />
          <path d="M0 2 v-18" stroke="#fdf8ea" strokeWidth="3" />
          <circle cx="0" cy="-18" r="5" fill="#a3dfc6" />
          {[[-40, -4], [40, -4], [-26, -20], [26, -20]].map(([dx, dy], i) => (
            <g key={i}>
              <rect x={dx - 2} y={dy} width="4" height="12" fill="#8a5a2b" />
              <circle cx={dx} cy={dy - 6} r={i < 2 ? 14 : 11} fill={i % 2 ? '#2f8f5b' : '#38ab83'} />
            </g>
          ))}
        </g>
      );
    case 'meaning': // جسر المعاني
      return (
        <g transform={t}>
          <path d="M-56 10 q56 -56 112 0" fill="none" stroke="#a9711a" strokeWidth="10" />
          <path d="M-56 10 q56 -56 112 0" fill="none" stroke="#e9c45a" strokeWidth="5" />
          {[-36, -18, 0, 18, 36].map((dx) => (
            <line key={dx} x1={dx} y1={-14 + Math.abs(dx) * 0.5} x2={dx} y2="10" stroke="#875318" strokeWidth="3" />
          ))}
          <rect x="-62" y="-6" width="12" height="20" fill="#f9efcb" stroke="#a9711a" />
          <rect x="50" y="-6" width="12" height="20" fill="#f9efcb" stroke="#a9711a" />
        </g>
      );
    case 'sentence': // مكتبة الجمل
      return (
        <g transform={t}>
          <rect x="-44" y="-36" width="88" height="48" rx="3" fill="#f9efcb" stroke="#a9711a" strokeWidth="2" />
          <path d="M-24 -36 a24 24 0 0 1 48 0z" fill="#147f7d" />
          <circle cx="0" cy="-62" r="3" fill="#e9c45a" />
          <path d="M0 -60 v4" stroke="#e9c45a" strokeWidth="2" />
          {[-30, -14, 2, 18].map((dx, i) => (
            <rect key={dx} x={dx} y="-22" width="12" height="30" rx="2" fill={['#e4528a', '#178f69', '#e0ad35', '#1a9d99'][i]} />
          ))}
          <path d="M-50 12 h100" stroke="#a9711a" strokeWidth="3" />
        </g>
      );
    case 'spelling': // مرصد الإملاء
      return (
        <g transform={t}>
          <rect x="-30" y="-20" width="60" height="32" fill="#fdf8ea" stroke="#a9711a" strokeWidth="2" />
          <path d="M-34 -20 a34 32 0 0 1 68 0z" fill="#1a9d99" stroke="#136665" strokeWidth="2" />
          <path d="M6 -38 l34 -22 l5 8 l-34 22z" fill="#e9c45a" stroke="#875318" strokeWidth="1.5" />
          <circle cx="44" cy="-58" r="6" fill="#5fd0c9" stroke="#875318" />
          <rect x="-8" y="-4" width="16" height="16" rx="8" fill="#875318" />
        </g>
      );
    case 'lam': // قصر الشمس والقمر
      return (
        <g transform={t}>
          <rect x="-46" y="-30" width="92" height="42" fill="#f9efcb" stroke="#a9711a" strokeWidth="2" />
          <circle cx="-22" cy="-46" r="14" fill="#e0ad35" />
          {Array.from({ length: 8 }).map((_, i) => (
            <line key={i} x1="-22" y1="-46" x2={-22 + Math.cos((i * Math.PI) / 4) * 22} y2={-46 + Math.sin((i * Math.PI) / 4) * 22}
              stroke="#e0ad35" strokeWidth="3" strokeLinecap="round" />
          ))}
          <path d="M28 -62 a16 16 0 1 0 10 28 a12 12 0 1 1 -10 -28z" fill="#5fd0c9" stroke="#136665" />
          <path d="M-12 12 v-20 a12 12 0 0 1 24 0 v20z" fill="#0b5e47" />
          {[-38, 30].map((dx) => (
            <path key={dx} d={`M${dx} -10 v-8 a4 4 0 0 1 8 0 v8z`} fill="#147f7d" />
          ))}
        </g>
      );
    case 'treasures': // قلعة الكنوز
      return (
        <g transform={t}>
          <rect x="-44" y="-34" width="88" height="46" fill="#e7d3a4" stroke="#875318" strokeWidth="2" />
          {[-44, -26, -8, 10, 28].map((dx) => (
            <rect key={dx} x={dx} y="-44" width="12" height="12" fill="#e7d3a4" stroke="#875318" strokeWidth="1.5" />
          ))}
          <rect x="-58" y="-56" width="20" height="68" fill="#d9be84" stroke="#875318" strokeWidth="2" />
          <rect x="38" y="-56" width="20" height="68" fill="#d9be84" stroke="#875318" strokeWidth="2" />
          <path d="M-60 -56 l12 -14 l12 14z M36 -56 l12 -14 l12 14z" fill="#0b5e47" />
          <rect x="-16" y="-8" width="32" height="20" rx="3" fill="#875318" />
          <path d="M-16 -8 q16 -14 32 0" fill="#a9711a" />
          <circle cx="0" cy="0" r="3" fill="#e9c45a" />
          <circle cx="-8" cy="-12" r="3" fill="#e9c45a" />
          <circle cx="8" cy="-13" r="2.5" fill="#5fd0c9" />
        </g>
      );
    case 'final': // قصر الضاد
      return (
        <g transform={t}>
          <rect x="-62" y="-40" width="124" height="52" fill="#fdf8ea" stroke="#a9711a" strokeWidth="2" />
          <path d="M-28 -40 a28 30 0 0 1 56 0z" fill="#e0ad35" stroke="#875318" strokeWidth="2" />
          <path d="M0 -70 v-12" stroke="#875318" strokeWidth="2" />
          <path d="M0 -88 a6 6 0 1 0 4 10 a5 5 0 1 1 -4 -10z" fill="#c99222" />
          {[-56, 46].map((dx) => (
            <g key={dx}>
              <rect x={dx} y="-84" width="10" height="56" fill="#f9efcb" stroke="#a9711a" />
              <path d={`M${dx - 2} -84 l7 -14 l7 14z`} fill="#178f69" />
              <rect x={dx - 2} y="-60" width="14" height="4" fill="#e0ad35" />
            </g>
          ))}
          {[-44, -26, 18, 36].map((dx) => (
            <path key={dx} d={`M${dx} -10 v-12 a4 4 0 0 1 8 0 v12z`} fill="#147f7d" />
          ))}
          <path d="M-12 12 v-22 a12 12 0 0 1 24 0 v22z" fill="#0b5e47" stroke="#e9c45a" strokeWidth="2" />
          <path d="M-62 -40 h124" stroke="#e9c45a" strokeWidth="4" />
        </g>
      );
  }
}

export function CityMap({ points, completed }: { points: MapPoint[]; completed: Set<StationId> }) {
  const pts = points.map((p) => [(p.x / 100) * W, (p.y / 100) * H] as [number, number]);
  const road = catmull(pts);
  // الجزء المكتمل من الطريق
  let doneCount = 0;
  while (doneCount < points.length && completed.has(points[doneCount].id)) doneCount++;
  const doneRoad = catmull(pts.slice(0, Math.min(doneCount + 1, pts.length)));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6e7bf" />
          <stop offset="1" stopColor="#efd9a3" />
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2fb9b3" />
          <stop offset="1" stopColor="#1a9d99" />
        </linearGradient>
        <pattern id="tiles" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M20 4 l4 12 12 4 -12 4 -4 12 -4 -12 -12 -4 12 -4z" fill="#c99222" opacity=".07" />
        </pattern>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#5f381a" floodOpacity=".28" />
        </filter>
      </defs>

      <rect width={W} height={H} fill="url(#sand)" />
      <rect width={W} height={H} fill="url(#tiles)" />

      {/* كثبان وتلال */}
      <path d="M0 700 q120 -80 260 -30 t300 10 t440 -40 V700z" fill="#e9cf8f" opacity=".7" />
      <path d="M0 80 q160 40 320 0 t360 10 t320 -30 V0 H0z" fill="#a3dfc6" opacity=".55" />
      <path d="M0 40 q200 50 420 10 t580 0 V0 H0z" fill="#6cc8a5" opacity=".45" />

      {/* النهر */}
      <path
        d="M-20 470 C 120 420, 200 470, 320 450 S 520 400, 640 430 S 860 470, 1020 410"
        fill="none" stroke="#a3dfc6" strokeWidth="58" strokeLinecap="round" opacity=".7"
      />
      <path
        d="M-20 470 C 120 420, 200 470, 320 450 S 520 400, 640 430 S 860 470, 1020 410"
        fill="none" stroke="url(#water)" strokeWidth="38" strokeLinecap="round"
      />
      <path
        d="M-20 470 C 120 420, 200 470, 320 450 S 520 400, 640 430 S 860 470, 1020 410"
        fill="none" stroke="#fdf8ea" strokeWidth="2" strokeDasharray="10 30" opacity=".7"
      >
        <animate attributeName="stroke-dashoffset" from="0" to="-80" dur="4s" repeatCount="indefinite" />
      </path>

      {/* واحة */}
      <ellipse cx="930" cy="610" rx="60" ry="30" fill="#a3dfc6" />
      <ellipse cx="930" cy="610" rx="44" ry="20" fill="url(#water)" />
      <ellipse cx="480" cy="250" rx="46" ry="20" fill="#a3dfc6" />
      <ellipse cx="480" cy="250" rx="32" ry="13" fill="url(#water)" />

      {/* بيوت ونخيل للزينة */}
      {[[960, 520], [300, 640], [560, 640], [110, 620], [380, 330], [620, 320], [180, 230], [760, 130], [420, 120], [900, 360]].map(([x, y], i) => (
        <House key={i} x={x} y={y} c={i % 2 ? '#f9efcb' : '#f2dc93'} />
      ))}
      {[[980, 660], [880, 590], [690, 610], [470, 660], [30, 560], [60, 380], [330, 260], [520, 290], [640, 230], [960, 220], [970, 120], [150, 120], [80, 260], [820, 400], [560, 380]].map(([x, y], i) => (
        <Palm key={i} x={x} y={y} s={0.8 + (i % 3) * 0.15} />
      ))}

      {/* الطريق الذهبي */}
      <path d={road} fill="none" stroke="#875318" strokeWidth="30" strokeLinecap="round" opacity=".25" transform="translate(0 6)" />
      <path d={road} fill="none" stroke="#f9efcb" strokeWidth="28" strokeLinecap="round" />
      <path d={road} fill="none" stroke="#e0ad35" strokeWidth="3" strokeDasharray="2 14" strokeLinecap="round" />
      {doneCount > 0 && (
        <path d={doneRoad} fill="none" stroke="#e9c45a" strokeWidth="12" strokeLinecap="round" opacity=".9">
          <animate attributeName="stroke-opacity" values=".6;1;.6" dur="2.4s" repeatCount="indefinite" />
        </path>
      )}

      {/* المباني */}
      <g filter="url(#soft)">
        {points.map((p, i) => (
          <Building key={p.id} id={p.id} x={pts[i][0]} y={pts[i][1]} />
        ))}
      </g>

      {/* طيور */}
      <g stroke="#0a3d31" strokeWidth="2" fill="none" opacity=".5">
        <path d="M600 60 q6 -6 12 0 q6 -6 12 0">
          <animateTransform attributeName="transform" type="translate" values="0 0; -80 10; 0 0" dur="16s" repeatCount="indefinite" />
        </path>
        <path d="M640 80 q5 -5 10 0 q5 -5 10 0">
          <animateTransform attributeName="transform" type="translate" values="0 0; -70 6; 0 0" dur="14s" repeatCount="indefinite" />
        </path>
      </g>
    </svg>
  );
}
