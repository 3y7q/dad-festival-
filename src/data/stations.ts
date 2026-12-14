import type { Settings, StationId, StationMeta } from '../lib/types';

export const STATIONS: StationMeta[] = [
  { id: 'trace', number: 1, title: 'تتبع الحروف', subtitle: 'بوابة الخط العربي', icon: '✍️', color: '#178f69', x: 86, y: 82 },
  { id: 'hunter', number: 2, title: 'صائدة الحروف', subtitle: 'سوق الحروف', icon: '🔎', color: '#1a9d99', x: 62, y: 86 },
  { id: 'order', number: 3, title: 'ترتيب الحروف', subtitle: 'برج الكلمات', icon: '🧩', color: '#c99222', x: 38, y: 83 },
  { id: 'number', number: 4, title: 'المفرد والمثنى والجمع', subtitle: 'حديقة الأعداد', icon: '🌳', color: '#38ab83', x: 14, y: 72 },
  { id: 'meaning', number: 5, title: 'الأضداد والمترادفات', subtitle: 'جسر المعاني', icon: '🌉', color: '#e4528a', x: 22, y: 47 },
  { id: 'sentence', number: 6, title: 'أكملي الجملة', subtitle: 'مكتبة الجمل', icon: '📚', color: '#147f7d', x: 47, y: 54 },
  { id: 'spelling', number: 7, title: 'صيد الأخطاء', subtitle: 'مرصد الإملاء', icon: '🔭', color: '#a9711a', x: 73, y: 50 },
  { id: 'lam', number: 8, title: 'اللام الشمسية والقمرية', subtitle: 'قصر الشمس والقمر', icon: '🌞', color: '#e0ad35', x: 87, y: 25 },
  { id: 'treasures', number: 9, title: 'كنوز اللغة العربية', subtitle: 'قلعة الكنوز', icon: '💎', color: '#0d7556', x: 59, y: 19 },
  { id: 'final', number: 10, title: 'التحدي الكبير', subtitle: 'قصر الضاد', icon: '🏆', color: '#875318', x: 29, y: 17 },
];

export const stationById = (id: StationId) => STATIONS.find((s) => s.id === id)!;

export const ALL_ENABLED: Record<StationId, boolean> = Object.fromEntries(
  STATIONS.map((s) => [s.id, true]),
) as Record<StationId, boolean>;

export const DEFAULT_SETTINGS: Settings = {
  festivalTitle: 'مهرجان الضاد',
  slogan: 'لغتي هويتي… وبها أرتقي',
  occasion: 'اليوم العالمي للغة العربية – 18 ديسمبر',
  eventDate: '12-18',
  schoolName: 'الابتدائية ١١٣',
  teacherName: 'علياء المالكي',
  principalName: 'أمينة الأسمري',
  logo: null,
  certificateTitle: 'سفيرة الضاد',
  participatingGrades: [1, 2, 3, 4, 5, 6],
  questionsPerStation: 6,
  finalQuestions: 10,
  traceLetters: 4,
  enabledStations: ALL_ENABLED,
  openAllStations: false,
  sfx: true,
  speech: true,
  roundId: 'r1',
  aboutArabic:
    'اللغة العربية لغة القرآن الكريم، يتحدث بها أكثر من أربعمئة مليون إنسان، وهي من اللغات الرسمية الست في الأمم المتحدة. تُسمّى «لغة الضاد» لأن حرف الضاد صوت مميز فيها، وحروفها ثمانية وعشرون حرفًا تُكتب من اليمين إلى اليسار في خط جميل يزيّن المساجد والكتب.',
};

export const GRADE_NAMES = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];
export const gradeLabel = (g: number) => `الصف ${GRADE_NAMES[g] ?? g} الابتدائي`;
export const levelForGrade = (g: number) => (g <= 3 ? 1 : 2) as 1 | 2;
export const levelLabel = (l: number) =>
  l === 1 ? 'المستوى الأول (الصفوف ١–٣)' : 'المستوى الثاني (الصفوف ٤–٦)';
