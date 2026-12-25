import { ApiError, http } from "./http";
import type { Exercise, Lesson, Word } from "../content/types";

export type PublicLesson = Omit<Lesson, "homework">;
/** Uyga vazifa mashqlari javobsiz keladi. */
export type PublicExercise = Exercise extends infer E ? (E extends Exercise ? Omit<E, "answer" | "accept"> : never) : never;

export interface HomeworkData {
  lessonId: string;
  /** "review" bo'lsa — bu takrorlash testining 2-qismi (so'zlar testi). */
  kind?: "review";
  title: string;
  homework: { memorize: Word[]; exercises: PublicExercise[] };
}

export interface PublicUser {
  name: string;
  xp: number;
  streak: number;
  lastActiveDay: string | null;
  email: string | null;
  hasPassword: boolean;
  google: boolean;
  apple: boolean;
  vip: boolean;
  vipUntil: string | null;
  /** true — darsdagi oddiy mashqlarni o'tkazib yuborish tugmasi ko'rinadi. */
  canSkip: boolean;
}

export interface Providers {
  google: boolean;
  apple: boolean;
  password: boolean;
}

export interface LessonSummary {
  id: string;
  /** "review" — takrorlash testi (dars raqami berilmaydi). */
  kind?: "review";
  title: string;
  goal: string;
  unlocked: boolean;
  completed: boolean;
  bestScore: number | null;
  total: number;
  homeworkDone: boolean;
  homeworkBest: number | null;
  homeworkTotal: number;
}

export interface UnitSummary {
  id: string;
  title: string;
  description: string;
  lessons: LessonSummary[];
}

export interface SubmitResult {
  score: number;
  total: number;
  passed: boolean;
  xpGained: number;
  results: Record<string, { correct: boolean; answer: string }>;
  user: PublicUser;
  homeworkUnlocked?: boolean;
  nextLessonId?: string | null;
}

/** Ustoz rejimi: "homework" — uy vazifasi so'zlarini so'rash. */
export type TeacherFocus = "homework";

export interface TeacherSession {
  signedUrl: string;
  dynamicVariables: Record<string, string>;
  remainingToday: number;
}

export { ApiError };

/**
 * Eski "call" funksiyasi o'rniga endi Axios ishlatiladi.
 * Tashqi ko'rinishi o'zgarmadi, shuning uchun sahifalardagi kodni o'zgartirish shart emas.
 */
async function call<T>(path: string, init: { method?: "GET" | "POST" | "PATCH" | "DELETE"; data?: unknown } = {}): Promise<T> {
  const res = await http.request<T>({
    url: path,
    method: init.method ?? "GET",
    // Axios obyektni o'zi JSON'ga aylantiradi va "Content-Type: application/json" qo'yadi.
    data: init.data,
  });
  return res.data;
}

export const api = {
  me: () => call<{ user: PublicUser }>("/me"),
  providers: () => call<Providers>("/auth/providers"),
  register: (email: string, password: string, name: string) =>
    call<{ user: PublicUser }>("/auth/register", { method: "POST", data: ({ email, password, name }) }),
  login: (email: string, password: string) =>
    call<{ user: PublicUser }>("/auth/login", { method: "POST", data: ({ email, password }) }),
  logout: () => call<{ ok: boolean }>("/auth/logout", { method: "POST" }),
  course: () => call<{ units: UnitSummary[]; user: PublicUser | null }>("/course"),
  lesson: (id: string) => call<{ lesson: PublicLesson }>(`/lessons/${encodeURIComponent(id)}`),
  /** O'yin so'zlari: 1-darsdan yetib kelingan darsgacha. */
  gameWords: () => call<{ words: Pick<Word, "en" | "uz" | "icon">[] }>("/game/words"),
  homework: (id: string) => call<HomeworkData>(`/lessons/${encodeURIComponent(id)}/homework`),
  submitHomework: (id: string, answers: Record<string, string>) =>
    call<SubmitResult>(`/lessons/${encodeURIComponent(id)}/homework/submit`, {
      method: "POST",
      data: ({ answers }),
    }),
  // focus "homework": ustoz uy vazifasi so'zlarini so'raydi (uy vazifasi sahifasidan ochilganda).
  teacherChat: (lessonId: string, messages: { role: "user" | "teacher"; text: string }[], focus?: TeacherFocus) =>
    call<{ reply: string }>("/teacher/chat", { method: "POST", data: ({ lessonId, messages, focus }) }),
  teacherSession: (lessonId: string, focus?: TeacherFocus) =>
    call<TeacherSession>("/teacher/session", { method: "POST", data: ({ lessonId, focus }) }),
  submit: (id: string, answers: Record<string, string>) =>
    call<SubmitResult>(`/lessons/${encodeURIComponent(id)}/submit`, {
      method: "POST",
      data: ({ answers }),
    }),
  setName: (name: string) =>
    call<{ user: PublicUser }>("/me", { method: "PATCH", data: ({ name }) }),
  deleteMe: () => call<{ ok: boolean }>("/me", { method: "DELETE" }),
};

export function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === "network") return "Internet aloqasi yo'q. Ulanishni tekshirib, qayta urinib ko'ring.";
    if (e.code === "timeout") return "Server javob bermadi. Birozdan keyin qayta urinib ko'ring.";
    if (e.status === 429) return "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring.";
    if (e.code === "not_found") return "Bunday dars topilmadi. Bosh sahifadan darsni tanlang.";
    if (e.code === "locked") return "Bu dars hali yopiq. Avval oldingi dars va uyga vazifani tugating.";
    if (e.code === "lesson_not_passed") return "Uyga vazifa dars tugagandan keyin ochiladi.";
    if (e.code === "teacher_unavailable") return `Ustoz hozircha ulanmagan (sabab: ${e.detail ?? (e.status === 503 ? "kalit yo'q" : e.status)}). Birozdan keyin urinib ko'ring.`;
    if (e.code === "vip_required") return "Ustoz bilan savol-javob faqat VIP foydalanuvchilar uchun.";
    if (e.code === "chat_unavailable") return `Ustoz hozir javob bera olmadi (sabab: ${e.detail ?? e.status}). Birozdan keyin urinib ko'ring.`;
    if (e.code === "chat_key_invalid") return `Yozma ustoz ulanmadi: Gemini kaliti noto'g'ri (${e.detail ?? e.status}).`;
    if (e.code === "chat_busy") return "Ustoz hozir band (Gemini limiti). Bir daqiqadan keyin qayta yozing.";
    if (e.code === "chat_blocked") return "Bu savolga javob berib bo'lmaydi. Savolni boshqacha yozib ko'ring.";
    if (e.code === "teacher_chat_limit") return "Bir soatlik xabar limiti tugadi. Birozdan keyin davom eting.";
    if (e.code === "teacher_key_invalid") return "Ustoz ulanmadi: ElevenLabs kaliti noto'g'ri (401). Kalitni Cloudflare'da qayta qo'ying.";
    if (e.code === "teacher_key_permission") return "Ustoz ulanmadi: ElevenLabs kalitida \"ElevenLabs Agents\" ruxsati yo'q (403).";
    if (e.code === "teacher_agent_missing") return "Ustoz ulanmadi: kalit boshqa ElevenLabs akkauntiga tegishli, ustoz topilmadi (404).";
    if (e.code === "teacher_daily_limit") return "Bugungi ustoz suhbatlari limiti tugadi. Ertaga davom etamiz!";
    if (e.code === "invalid_credentials") return "Email yoki parol noto'g'ri.";
    if (e.code === "invalid_email") return "Email manzilini to'g'ri yozing, masalan: ism@gmail.com";
    if (e.code === "weak_password") return "Parol kamida 8 ta belgidan iborat bo'lishi kerak.";
    if (e.code === "email_taken") return "Bu email bilan akkaunt bor. \"Kirish\" bo'limidan kiring.";
    if (e.code === "invalid_name") return "Ism 30 belgidan oshmasin va < > belgilarisiz bo'lsin.";
    if (e.status === 401) return "Kirish muddati tugadi. Qaytadan kiring.";
  }
  return "Internet aloqasini tekshirib, qayta urinib ko'ring.";
}

/** Google/Apple orqali kirishda qaytgan xato kodlari. */
export function oauthErrorText(code: string): string {
  switch (code) {
    case "email_exists": return "Bu email boshqa usul bilan ro'yxatdan o'tgan.";
    case "provider_disabled": return "Bu kirish usuli hali sozlanmagan.";
    case "oauth_state": return "Kirish muddati o'tib ketdi. Qaytadan urinib ko'ring.";
    default: return "Kirish amalga oshmadi. Qaytadan urinib ko'ring.";
  }
}
