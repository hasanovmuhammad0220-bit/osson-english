export interface Word {
  en: string;
  uz: string;
  /** Talaffuz o'zbek harflarida, boshlovchilar uchun taxminiy yordam. */
  say: string;
  /** So'z rasmi: emoji (3D rasm tanlangunga qadar) yoki /img/... yo'li. */
  icon?: string;
}

interface BaseExercise {
  id: string;
}

/** Variantlardan to'g'risini tanlash. */
export interface ChoiceExercise extends BaseExercise {
  type: "choice";
  prompt: string;
  options: string[];
  answer: string;
}

/** Inglizcha audio eshitib, ma'nosini tanlash. */
export interface ListenExercise extends BaseExercise {
  type: "listen";
  audio: string;
  /** Savol; bo'lmasa "ma'nosini tanlang" deb so'raladi. */
  question?: string;
  /** Audio tarjimasi: javob tekshirilgandan keyin matn bilan birga ko'rsatiladi. */
  uz?: string;
  options: string[];
  answer: string;
}

/** So'zlardan gap tuzish. */
export interface OrderExercise extends BaseExercise {
  type: "order";
  prompt: string;
  words: string[];
  answer: string;
}

/** Inglizcha yozish (yodlash uchun). `accept` qo'shimcha to'g'ri variantlar. */
export interface WriteExercise extends BaseExercise {
  type: "write";
  prompt: string;
  answer: string;
  accept?: string[];
}

/** Diktant: eshitganini yozish. `gap` bo'lsa gap matni ko'rinadi va faqat "___" o'rnidagi so'z yoziladi. */
export interface DictationExercise extends BaseExercise {
  type: "dictation";
  audio: string;
  gap?: string;
  uz: string;
  answer: string;
  accept?: string[];
}

export type Exercise = ChoiceExercise | ListenExercise | OrderExercise | WriteExercise | DictationExercise;

/** Eshitish va yozish mashqlari (20-darsdan boshlab), osondan qiyinga. */
export interface Skills {
  listening: Exercise[];
  writing: Exercise[];
}

export interface Example {
  en: string;
  uz: string;
  /** 3D rasm uchun emoji; bo'lmasa gapdagi so'zdan avtomatik tanlanadi. */
  icon?: string;
}

/** Darsning grammatika qismi: matnda ko'rsatiladi va AI ustoz shu mavzuni tushuntiradi. */
export interface Grammar {
  topic: string;
  explain: string[];
  examples: Example[];
  /** Grammatika sahnasi rasmi (3D), ixtiyoriy. */
  image?: string;
}

export interface Homework {
  /** Yodlash uchun so'zlar (dars so'zlari + qo'shimcha). */
  memorize: Word[];
  exercises: Exercise[];
}

export interface Lesson {
  id: string;
  /** "review" — takrorlash testi: yangi so'z yo'q, 1-qism grammatika testi, 2-qism (homework) so'zlar testi. */
  kind?: "review";
  /** true bo'lsa darsda 26 harfli alifbo bosqichi ko'rsatiladi. */
  alphabet?: boolean;
  title: string;
  goal: string;
  grammar: Grammar;
  words: Word[];
  exercises: Exercise[];
  /** Mashqlardan keyingi eshitish va yozish qismi; ular ham dars natijasiga kiradi. */
  skills?: Skills;
  homework: Homework;
}

export interface Unit {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}
