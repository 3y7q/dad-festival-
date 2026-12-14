export type Level = 1 | 2;
export type StationId =
  | 'trace'
  | 'hunter'
  | 'order'
  | 'number'
  | 'meaning'
  | 'sentence'
  | 'spelling'
  | 'lam'
  | 'treasures'
  | 'final';

/** المستوى الذي يناسبه السؤال: 1 أو 2 أو 0 = للمستويين */
export type QLevel = 0 | 1 | 2;

interface QBase {
  id: string;
  station: Exclude<StationId, 'trace' | 'final'>;
  level: QLevel;
  /** توضيح أو تلميح يظهر بعد المحاولة الخاطئة */
  hint?: string;
  /** رمز تعبيري مساعد (صورة الكلمة) */
  emoji?: string;
}

export interface McqQuestion extends QBase {
  type: 'mcq';
  prompt: string;
  /** نص كبير يُعرض بارزًا (كلمة/حرف/جملة) */
  focus?: string;
  choices: string[];
  answer: number;
  /** نص يُنطق عند الضغط على زر الاستماع */
  speak?: string;
}

export interface OrderLettersQuestion extends QBase {
  type: 'order-letters';
  prompt: string;
  /** الكلمة الصحيحة؛ تُقسَّم إلى حروف تلقائيًا */
  word: string;
}

export interface OrderWordsQuestion extends QBase {
  type: 'order-words';
  prompt: string;
  /** الجملة الصحيحة؛ تُقسَّم إلى كلمات بالمسافات */
  sentence: string;
}

export interface MatchQuestion extends QBase {
  type: 'match';
  prompt: string;
  /** أزواج متطابقة [يمين، يسار] */
  pairs: [string, string][];
}

export interface ClassifyQuestion extends QBase {
  type: 'classify';
  prompt: string;
  groups: [string, string];
  /** كل عنصر: [النص، رقم المجموعة 0 أو 1] */
  items: [string, 0 | 1][];
  speakItems?: boolean;
}

export interface SpotQuestion extends QBase {
  type: 'spot';
  prompt: string;
  /** الجملة كما تظهر (فيها كلمة خاطئة) */
  sentence: string;
  /** ترتيب الكلمة الخاطئة في الجملة (يبدأ من 0) */
  wrongIndex: number;
  /** الاختيارات لتصحيح الكلمة */
  choices: string[];
  answer: number;
}

export type Question =
  | McqQuestion
  | OrderLettersQuestion
  | OrderWordsQuestion
  | MatchQuestion
  | ClassifyQuestion
  | SpotQuestion;

export type QuestionType = Question['type'];

export interface StationMeta {
  id: StationId;
  number: number;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  /** موضع المحطة على الخريطة بالنسبة المئوية */
  x: number;
  y: number;
}

export interface Settings {
  festivalTitle: string;
  slogan: string;
  occasion: string;
  /** شهر-يوم المناسبة "12-18" */
  eventDate: string;
  schoolName: string;
  teacherName: string;
  principalName: string;
  logo: string | null;
  certificateTitle: string;
  participatingGrades: number[];
  questionsPerStation: number;
  finalQuestions: number;
  traceLetters: number;
  enabledStations: Record<StationId, boolean>;
  openAllStations: boolean;
  sfx: boolean;
  speech: boolean;
  aboutArabic: string;
  /** معرّف دورة المسابقة؛ يتغير عند إعادة الضبط فيُصفَّر تقدم الطالبات */
  roundId: string;
}

export interface AppConfig {
  settings: Settings;
  /** null = استخدام بنك الأسئلة الافتراضي */
  questions: Question[] | null;
  updatedAt: string;
}

export interface StationProgress {
  completed: boolean;
  stars: number;
  bestScore: number;
  correct: number;
  total: number;
  points: number;
  attempts: number;
  completedAt?: string;
}

export interface StudentProfile {
  id: string;
  roundId: string;
  name: string;
  grade: number;
  level: Level;
  points: number;
  stations: Partial<Record<StationId, StationProgress>>;
  badges: string[];
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
}

export interface ResultRow {
  id: string;
  name: string;
  grade: number;
  level: Level;
  points: number;
  stars: number;
  correct: number;
  total: number;
  completedStations: number;
  badges: string[];
  stations: Partial<Record<StationId, StationProgress>>;
  finishedAt?: string | null;
  updatedAt: string;
}
