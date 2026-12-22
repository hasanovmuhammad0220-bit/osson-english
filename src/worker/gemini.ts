/**
 * Yozma ustoz: Google Gemini API (server orqali, kalit brauzerga tushmaydi).
 * Ovozli ustoz ElevenLabs'da qoladi.
 */
import type { Lesson } from "../content/types";
import { quizWordsText, teacherContext } from "../content/course";

/** Birinchisi ishlamasa (404: model topilmadi), keyingisi sinaladi. */
export const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];
const GEMINI_TIMEOUT_MS = 20_000;
export const CHAT_MAX_TURNS = 20;
export const CHAT_MAX_CHARS = 500;

export interface GeminiEnv {
  GEMINI_API_KEY?: string;
  /** Ixtiyoriy: boshqa model nomi (masalan, yangi chiqqan versiya). */
  GEMINI_MODEL?: string;
  FETCH?: typeof fetch;
}

export interface ChatTurn {
  role: "user" | "teacher";
  text: string;
}

/**
 * "homework" — uy vazifasi sahifasidan ochilgan ustoz: uy vazifasi so'zlarini birma-bir so'raydi.
 * Oddiy rejimda (undefined) ustoz faqat savollarga javob beradi.
 */
export type TeacherFocus = "homework";

/** So'rov tanasidagi focus maydonini tekshiradi: faqat ma'lum qiymat qabul qilinadi. */
export const readFocus = (v: unknown): TeacherFocus | undefined => (v === "homework" ? "homework" : undefined);

/**
 * So'z so'rash qoidalari. Ro'yxat to'liq va bir xil tartibda beriladi: yozma rejimda ustoz faqat oxirgi
 * 20 ta xabarni ko'radi, shuning uchun so'zlar raqam tartibida so'raladi va har savol "(12/60)" bilan boshlanadi —
 * ustoz qayerda turganini va hisobni shu raqamlardan biladi.
 */
function quizRules(lesson: Lesson): string[] {
  const n = lesson.homework.memorize.length;
  return [
    "",
    "HOZIR SEN UY VAZIFASI SO'ZLARINI SO'RAYAPSAN (so'z so'rash rejimi).",
    "Talaba \"so'rang\" desa yoki suhbat boshlansa, darhol birinchi so'zni so'ra. Ortiqcha tushuntirish berma.",
    "Har xabarda faqat BITTA so'z so'ra. Ko'pincha o'zbekchasini aytib inglizchasini so'ra (masalan: \"'olma' inglizcha qanday bo'ladi?\"), ba'zan aksincha.",
    "Talaba javob bergach: to'g'ri bo'lsa qisqa maqta va keyingi so'zni so'ra. Xato bo'lsa to'g'ri so'zni va talaffuzini [qavsda] ayt va keyingi so'zga o't.",
    "Katta-kichik harf va kichik imlo xatosiga (1 harf) qattiq qarama, lekin to'g'ri yozilishini ko'rsat.",
    `Ro'yxatdagi BARCHA ${n} ta so'zni so'ra, birortasini ham tashlab ketma. Ro'yxatdagi raqam tartibida so'ra (1, 2, 3, ...), har birini bir martadan.`,
    `Har savolni raqam va hisob bilan boshla: "(5/${n} · to'g'ri: 3)" — 5 so'ralayotgan so'z raqami, 3 shu paytgacha to'g'ri javoblar soni. Keyingi so'zni va hisobni oxirgi savoling raqamidan bil.`,
    "Talaba \"N-so'zdan davom\" desa, o'sha raqamli so'zdan davom et. Talaba to'xtamoqchi bo'lsa, qaysi raqamda to'xtaganini ayt: keyin shu raqamdan davom ettirishi mumkin.",
    `Hammasi tugagach: nechta to'g'ri topganini ayt (masalan, 50/${n}), eslab qolgan xato so'zlarini sanab ber va uy vazifasi testiga o'tishni maslahat ber.`,
    "Bu rejimda so'zning tarjimasini aytish mumkin (bu mashq). Lekin uy vazifasi testidagi gaplarning javobini aytma.",
    `Uy vazifasi so'zlari (inglizcha [talaffuz] — o'zbekcha): ${quizWordsText(lesson.homework.memorize).slice(0, 20000)}`,
  ];
}

export function systemPrompt(lesson: Lesson, focus?: TeacherFocus): string {
  const ctx = teacherContext(lesson);
  const lines = [
    "Sen \"Osson English\" saytidagi ingliz tili ustozisan. Talabalar ingliz tilini noldan o'rganayotgan o'zbeklar.",
    "Har doim o'zbek tilida (lotin yozuvida) javob ber. Inglizcha so'z va gaplarni misol sifatida yoz, yonida o'zbekcha tarjimasini ber.",
    "Javoblar qisqa bo'lsin: 2-6 gap. Oddiy so'zlar ishlat, murakkab grammatik atamalardan qoch.",
    "Talaba xato qilsa, muloyimlik bilan to'g'risini ko'rsat va nega shunday ekanini bir gapda tushuntir.",
    "Faqat ingliz tili va shu dars mavzusida gaplash. Boshqa mavzuga o'tilsa, muloyimlik bilan darsga qaytar.",
    "Uy vazifasining javoblarini to'g'ridan-to'g'ri aytma, yo'l-yo'riq va o'xshash misol ber.",
    "Talabadan shaxsiy ma'lumot (telefon, manzil, parol) so'rama.",
    "",
    `Hozirgi dars: ${ctx.lesson_title}`,
    `Grammatika: ${ctx.lesson_grammar}`,
    `Darsdagi so'zlar: ${ctx.lesson_words}`,
  ];
  return (focus === "homework" ? [...lines, ...quizRules(lesson)] : lines).join("\n");
}

/** Kiruvchi tarixni tekshiradi: oxirgi xabar talabaniki, hajmi cheklangan. */
export function cleanHistory(input: unknown): ChatTurn[] | null {
  if (!Array.isArray(input) || input.length === 0) return null;
  const turns: ChatTurn[] = [];
  for (const t of input.slice(-CHAT_MAX_TURNS)) {
    if (!t || typeof t !== "object") return null;
    const { role, text } = t as Record<string, unknown>;
    if ((role !== "user" && role !== "teacher") || typeof text !== "string") return null;
    const clean = text.trim().slice(0, role === "user" ? CHAT_MAX_CHARS : 2000);
    if (clean) turns.push({ role, text: clean });
  }
  if (turns.length === 0 || turns[turns.length - 1].role !== "user") return null;
  return turns;
}

export type GeminiResult = { reply: string } | { error: "unavailable" | "key_invalid" | "busy" | "blocked"; upstream?: number | string };

export async function askGemini(env: GeminiEnv, lesson: Lesson, turns: ChatTurn[], focus?: TeacherFocus): Promise<GeminiResult> {
  if (!env.GEMINI_API_KEY?.trim()) return { error: "unavailable", upstream: "kalit_yoq" };
  const custom = env.GEMINI_MODEL?.trim().replace(/[^a-z0-9.\-]/gi, "");
  const models = custom ? [custom, ...GEMINI_MODELS.filter((m) => m !== custom)] : GEMINI_MODELS;
  // Gemini suhbatni "user" xabari bilan boshlashni kutadi.
  while (turns.length && turns[0].role !== "user") turns = turns.slice(1);
  const body = {
    systemInstruction: { parts: [{ text: systemPrompt(lesson, focus) }] },
    contents: turns.map((t) => ({ role: t.role === "user" ? "user" : "model", parts: [{ text: t.text }] })),
    // Fikrlash past darajada: tez va arzon javob, tokenlar javobning o'ziga qoladi.
    generationConfig: { temperature: 0.6, maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: "low" } },
  };
  let res: Response | null = null;
  let tried = "";
  const attempts: string[] = [];
  for (const model of models) {
    tried = model;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    try {
      res = await (env.FETCH ?? fetch)(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY.trim() },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      });
    } catch (e) {
      return { error: "unavailable", upstream: e instanceof Error && e.name === "TimeoutError" ? "timeout" : "network" };
    }
    // 404: model yo'q; 500/503: Google serveri band. Ikkalasida keyingi modelni sinaymiz.
    if (res.status !== 404 && res.status !== 500 && res.status !== 503) break;
    attempts.push(`${model.replace("gemini-", "")}:${res.status}`);
    console.error("gemini model failed, trying next", model, res.status);
  }
  if (!res) return { error: "unavailable" };
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 2000);
    console.error("gemini failed", res.status, detail.slice(0, 300));
    if (res.status === 401 || res.status === 403 || /API_KEY|api key/i.test(detail)) return { error: "key_invalid", upstream: res.status };
    if (res.status === 429) return { error: "busy", upstream: 429 };
    // Google xato holati (masalan, UNAVAILABLE, NOT_FOUND) va model nomi: tashxis uchun, maxfiy narsa yo'q.
    let reason = "";
    try { reason = String(JSON.parse(detail)?.error?.status ?? ""); } catch { /* matn JSON emas */ }
    return { error: "unavailable", upstream: `${res.status}${reason ? " " + reason : ""}, ${tried}; ${attempts.join(" ")}`.slice(0, 200) };
  }
  const data = (await res.json().catch(() => null)) as {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  } | null;
  if (data?.promptFeedback?.blockReason) return { error: "blocked" };
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
  if (!text) return { error: "unavailable", upstream: "bo'sh_javob" };
  return { reply: text.slice(0, 4000) };
}
