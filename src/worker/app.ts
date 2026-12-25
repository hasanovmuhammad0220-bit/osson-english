import { Hono, type Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { COURSE, LESSONS, PASS_RATIO, findLesson, gradeExercise, gradedExercises, homeworkQuizWords, quizWordsText, teacherContext } from "../content/course";
import { collectWords } from "../content/review";
import type { Exercise, Lesson } from "../content/types";
import {
  type OAuthEnv, type Provider, authorizeUrl, exchangeCode, hashPassword, normalizeEmail,
  pkceChallenge, providerEnabled, safeEqual, validPassword, verifyPassword,
} from "./auth";
import {
  SECURITY_HEADERS, SESSION_COOKIE, SESSION_MAX_AGE,
  newId, newToken, previousDay, sha256, tashkentDay,
} from "./security";
import { type TtsEnv, getAudio } from "./tts";
import { type GeminiEnv, type TeacherFocus, askGemini, cleanHistory, readFocus } from "./gemini";

export interface Env extends OAuthEnv, TtsEnv, GeminiEnv {
  /** "on" bo'lsa email + parol bilan kirish yoqiladi. Hozircha faqat Google (egasining qarori). */
  PASSWORD_LOGIN?: string;
  /** "on" bo'lsa va Apple kalitlari bo'lsa Apple ID bilan kirish yoqiladi. */
  APPLE_LOGIN?: string;
  DB: D1Database;
  ASSETS?: Fetcher;
  /** ElevenLabs API kaliti: faqat `wrangler secret put` orqali, hech qachon kodda emas. */
  ELEVENLABS_API_KEY?: string;
  ELEVENLABS_AGENT_ID?: string;
  /** Testlar uchun: tashqi so'rovni almashtirish. */
  FETCH?: typeof fetch;
}

interface UserRow {
  id: string;
  name: string;
  xp: number;
  streak: number;
  last_active_day: string | null;
  email: string | null;
  has_password: number;
  google_sub: string | null;
  apple_sub: string | null;
  vip_until: string | null;
  can_skip: number;
}

const USER_COLS = "u.id, u.name, u.xp, u.streak, u.last_active_day, u.email, u.password_hash IS NOT NULL AS has_password, u.google_sub, u.apple_sub, u.vip_until, u.can_skip";

interface ProgressRow {
  lesson_id: string;
  best_score: number;
  total: number;
  hw_best: number | null;
  hw_total: number | null;
}

type Vars = { Bindings: Env; Variables: { user: UserRow } };
type Ctx = Context<Vars>;

const REGISTER_LIMIT_PER_HOUR = 10;
const LOGIN_LIMIT_PER_IP_HOUR = 30;
const LOGIN_LIMIT_PER_EMAIL_HOUR = 10;
const OAUTH_COOKIE = "osson_oauth";
export const TEACHER_SESSIONS_PER_DAY = 15;
// 26-darsdan keyingi so'zlar testida 446 ta javob bor, shuning uchun 64 KB (har javob baribir 200 belgi bilan cheklangan).
const MAX_BODY_BYTES = 64 * 1024;

export const app = new Hono<Vars>().basePath("/api");

// --- Umumiy himoya -------------------------------------------------------

function hostOf(origin: string): string | null {
  try {
    return new URL(origin).host;
  } catch {
    return null; // masalan, "null" origin
  }
}

app.use("*", async (c, next) => {
  if (c.req.method !== "GET" && c.req.method !== "HEAD") {
    // CSRF: cookie SameSite=Lax + boshqa saytdan kelgan so'rovlarni rad etish.
    const origin = c.req.header("Origin");
    if (origin && hostOf(origin) !== new URL(c.req.url).host) {
      return c.json({ error: "forbidden_origin" }, 403);
    }
    const len = Number(c.req.header("Content-Length") ?? "0");
    if (len > MAX_BODY_BYTES) return c.json({ error: "body_too_large" }, 413);
  }
  await next();
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) c.header(k, v);
  if (!c.res.headers.get("Cache-Control")) c.header("Cache-Control", "no-store");
});

app.onError((err, c) => {
  console.error("unhandled", err instanceof Error ? err.message : err);
  return c.json({ error: "internal_error" }, 500);
});

app.notFound((c) => c.json({ error: "not_found" }, 404));

// --- Yordamchilar --------------------------------------------------------

async function currentUser(c: Ctx): Promise<UserRow | null> {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token || token.length > 100) return null;
  const hash = await sha256(token);
  return c.env.DB.prepare(
    `SELECT ${USER_COLS} FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  ).bind(hash, Date.now()).first<UserRow>();
}

async function requireUser(c: Ctx, next: () => Promise<void>) {
  const user = await currentUser(c);
  if (!user) return c.json({ error: "no_session" }, 401);
  c.set("user", user);
  await next();
}

async function progressMap(db: D1Database, userId: string): Promise<Map<string, ProgressRow>> {
  const { results } = await db.prepare(
    "SELECT lesson_id, best_score, total, hw_best, hw_total FROM progress WHERE user_id = ?",
  ).bind(userId).all<ProgressRow>();
  return new Map(results.map((r) => [r.lesson_id, r]));
}

const enough = (score: number, total: number) => score >= Math.ceil(total * PASS_RATIO);
const lessonPassed = (p?: ProgressRow) => !!p && enough(p.best_score, p.total);
const homeworkPassed = (p?: ProgressRow) =>
  !!p && p.hw_best !== null && p.hw_total !== null && enough(p.hw_best, p.hw_total);

/**
 * Dars ochiq: birinchi dars, yoki oldingi dars VA uning uyga vazifasi o'tilgan bo'lsa.
 * Kursga yangi bosqich (masalan takrorlash testi) qo'shilganda, o'quvchi allaqachon boshlagan dars yopilib qolmaydi.
 */
function isUnlocked(index: number, progress: Map<string, ProgressRow>): boolean {
  if (index === 0) return true;
  if (progress.has(LESSONS[index].id)) return true;
  const prev = progress.get(LESSONS[index - 1].id);
  return lessonPassed(prev) && homeworkPassed(prev);
}

/** Rate limit: kalit bo'yicha soatlik oynada sanash. */
async function hitRateLimit(db: D1Database, key: string, limit: number): Promise<boolean> {
  const windowStart = Math.floor(Date.now() / 3600_000);
  const row = await db.prepare(
    `INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, 1)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN window_start = excluded.window_start THEN count + 1 ELSE 1 END,
       window_start = excluded.window_start
     RETURNING count`,
  ).bind(key, windowStart).first<{ count: number }>();
  return (row?.count ?? 0) > limit;
}

export function isVip(u: Pick<UserRow, "vip_until">, now = Date.now()): boolean {
  if (!u.vip_until) return false;
  const t = Date.parse(u.vip_until);
  return Number.isFinite(t) && t > now;
}

async function requireVip(c: Ctx, next: () => Promise<void>) {
  if (!isVip(c.get("user"))) return c.json({ error: "vip_required" }, 403);
  await next();
}

function publicUser(u: UserRow) {
  return {
    name: u.name, xp: u.xp, streak: u.streak, lastActiveDay: u.last_active_day,
    email: u.email, hasPassword: !!u.has_password, google: !!u.google_sub, apple: !!u.apple_sub,
    vip: isVip(u), vipUntil: isVip(u) ? u.vip_until : null,
    canSkip: !!u.can_skip,
  };
}

const isHttps = (c: Ctx) => new URL(c.req.url).protocol === "https:";

/** Yangi sessiya: tasodifiy token cookie'da, bazada faqat uning xeshi. */
async function startSession(c: Ctx, userId: string) {
  const token = newToken();
  await c.env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
  ).bind(await sha256(token), userId, new Date().toISOString(), Date.now() + SESSION_MAX_AGE * 1000).run();
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true, secure: isHttps(c), sameSite: "Lax", path: "/", maxAge: SESSION_MAX_AGE,
  });
}

async function createUser(db: D1Database, fields: { email: string | null; passwordHash?: string; google?: string; apple?: string; name?: string }) {
  const id = newId();
  // token_hash eski (mehmon) ustun: NOT NULL bo'lgani uchun ishlatilmaydigan tasodifiy qiymat yoziladi.
  await db.prepare(
    `INSERT INTO users (id, token_hash, name, email, password_hash, google_sub, apple_sub, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    id, `unused:${newToken()}`, fields.name ?? "", fields.email, fields.passwordHash ?? null,
    fields.google ?? null, fields.apple ?? null, new Date().toISOString(),
  ).run();
  return id;
}

const clientIp = (c: Ctx) => c.req.header("CF-Connecting-IP") ?? "local";

function validName(input: unknown): string | null {
  if (input === undefined) return "";
  if (typeof input !== "string") return null;
  const name = input.trim();
  return name.length > 30 || /[<>]/.test(name) ? null : name;
}

function nextStreak(user: UserRow): { streak: number; today: string } {
  const today = tashkentDay(new Date());
  if (user.last_active_day === today) return { streak: user.streak, today };
  return { streak: user.last_active_day === previousDay(today) ? user.streak + 1 : 1, today };
}

function grade(exercises: Exercise[], answers: Record<string, unknown>) {
  const results: Record<string, { correct: boolean; answer: string }> = {};
  let score = 0;
  for (const ex of exercises) {
    const correct = gradeExercise(ex, answers[ex.id]);
    if (correct) score++;
    results[ex.id] = { correct, answer: ex.answer };
  }
  return { score, total: exercises.length, results };
}

async function readAnswers(c: Ctx): Promise<Record<string, unknown> | null> {
  const body = await c.req.json().catch(() => null);
  const answers = body?.answers;
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return null;
  return answers as Record<string, unknown>;
}

/** Uyga vazifa javoblarsiz yuboriladi: uni server tekshiradi. */
function publicHomework(lesson: Lesson) {
  return {
    memorize: lesson.homework.memorize,
    exercises: lesson.homework.exercises.map((ex) => {
      const { answer: _a, ...rest } = ex as Exercise & { accept?: string[] };
      delete (rest as { accept?: string[] }).accept;
      return rest;
    }),
  };
}

function publicLesson(lesson: Lesson) {
  const { homework: _h, ...rest } = lesson;
  return rest;
}

/** Dars mavjud va foydalanuvchi uchun ochiq bo'lsa qaytaradi, aks holda xato javob. */
async function loadOpenLesson(c: Ctx, id: string) {
  const found = findLesson(id);
  if (!found) return { error: c.json({ error: "not_found" }, 404) } as const;
  const progress = await progressMap(c.env.DB, c.get("user").id);
  if (!isUnlocked(found.index, progress)) return { error: c.json({ error: "locked" }, 403) } as const;
  return { ...found, progress, prev: progress.get(found.lesson.id) } as const;
}

// --- Marshrutlar -----------------------------------------------------------

app.get("/health", (c) => c.json({ ok: true }));

// --- Kirish: email + parol ---------------------------------------------------

const passwordOn = (env: Env) => env.PASSWORD_LOGIN === "on";
const methodOn = (env: Env, p: Provider) =>
  p === "google" ? providerEnabled(env, "google") : env.APPLE_LOGIN === "on" && providerEnabled(env, "apple");

app.get("/auth/providers", (c) =>
  c.json({ google: methodOn(c.env, "google"), apple: methodOn(c.env, "apple"), password: passwordOn(c.env) }));

app.post("/auth/register", async (c) => {
  if (!passwordOn(c.env)) return c.json({ error: "method_disabled" }, 404);
  const body = await c.req.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  if (!email) return c.json({ error: "invalid_email" }, 400);
  if (!validPassword(body?.password)) return c.json({ error: "weak_password" }, 400);
  const name = validName(body?.name);
  if (name === null) return c.json({ error: "invalid_name" }, 400);

  if (await hitRateLimit(c.env.DB, `register:${await sha256(clientIp(c))}`, REGISTER_LIMIT_PER_HOUR)) {
    return c.json({ error: "rate_limited" }, 429);
  }
  const exists = await c.env.DB.prepare("SELECT 1 FROM users WHERE email = ?").bind(email).first();
  if (exists) return c.json({ error: "email_taken" }, 409);

  const id = await createUser(c.env.DB, { email, passwordHash: await hashPassword(body.password), name });
  await startSession(c, id);
  const user = await c.env.DB.prepare(`SELECT ${USER_COLS} FROM users u WHERE u.id = ?`).bind(id).first<UserRow>();
  return c.json({ user: publicUser(user!) }, 201);
});

app.post("/auth/login", async (c) => {
  if (!passwordOn(c.env)) return c.json({ error: "method_disabled" }, 404);
  const body = await c.req.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password.slice(0, 256) : "";
  if (!email || !password) return c.json({ error: "invalid_credentials" }, 401);

  if (
    await hitRateLimit(c.env.DB, `login-ip:${await sha256(clientIp(c))}`, LOGIN_LIMIT_PER_IP_HOUR) ||
    await hitRateLimit(c.env.DB, `login-email:${await sha256(email)}`, LOGIN_LIMIT_PER_EMAIL_HOUR)
  ) {
    return c.json({ error: "rate_limited" }, 429);
  }
  const row = await c.env.DB.prepare(
    `SELECT ${USER_COLS}, u.password_hash FROM users u WHERE u.email = ?`,
  ).bind(email).first<UserRow & { password_hash: string | null }>();
  if (!(await verifyPassword(password, row?.password_hash ?? null)) || !row) {
    return c.json({ error: "invalid_credentials" }, 401);
  }
  await startSession(c, row.id);
  return c.json({ user: publicUser(row) });
});

app.post("/auth/logout", async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token && token.length <= 100) {
    await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  }
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

// --- Kirish: Google va Apple ID (OAuth 2.0 / OpenID Connect) ----------------

const providerOf = (s: string | undefined): Provider | null => (s === "google" || s === "apple" ? s : null);
const callbackUrl = (c: Ctx, p: Provider) => `${new URL(c.req.url).origin}/api/auth/${p}/callback`;
const authFail = (c: Ctx, code: string) => c.redirect(`/#/login?error=${code}`, 302);

app.get("/auth/:provider/start", async (c) => {
  const p = providerOf(c.req.param("provider"));
  if (!p) return c.json({ error: "not_found" }, 404);
  if (!methodOn(c.env, p)) return authFail(c, "provider_disabled");
  const state = newToken();
  const verifier = newToken();
  setCookie(c, OAUTH_COOKIE, `${p}.${state}.${verifier}`, {
    httpOnly: true, secure: isHttps(c), sameSite: "Lax", path: "/api/auth", maxAge: 600,
  });
  return c.redirect(authorizeUrl(c.env, p, callbackUrl(c, p), state, await pkceChallenge(verifier)), 302);
});

app.get("/auth/:provider/callback", async (c) => {
  const p = providerOf(c.req.param("provider"));
  if (!p) return c.json({ error: "not_found" }, 404);
  const saved = (getCookie(c, OAUTH_COOKIE) ?? "").split(".");
  deleteCookie(c, OAUTH_COOKIE, { path: "/api/auth" });
  const code = c.req.query("code");
  const state = c.req.query("state") ?? "";
  // state: boshqa sayt foydalanuvchini o'z akkauntiga kiritib qo'yishining (login CSRF) oldini oladi.
  if (saved.length !== 3 || saved[0] !== p || !safeEqual(saved[1], state) || !code || code.length > 2048) {
    return authFail(c, "oauth_state");
  }
  if (!methodOn(c.env, p)) return authFail(c, "provider_disabled");

  const identity = await exchangeCode(c.env, p, code, callbackUrl(c, p), saved[2], c.env.FETCH ?? fetch);
  if (!identity) return authFail(c, "oauth_failed");

  const col = p === "google" ? "google_sub" : "apple_sub";
  let user = await c.env.DB.prepare(`SELECT u.id FROM users u WHERE u.${col} = ?`).bind(identity.sub).first<{ id: string }>();
  if (!user) {
    if (identity.email) {
      const byEmail = await c.env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(identity.email).first();
      // Email parol bilan ro'yxatdan o'tgan bo'lsa, avtomatik bog'lamaymiz (akkauntni egallab olishdan himoya).
      if (byEmail) return authFail(c, "email_exists");
    }
    const id = await createUser(c.env.DB, {
      email: identity.email, ...(p === "google" ? { google: identity.sub } : { apple: identity.sub }),
    });
    user = { id };
  }
  await startSession(c, user.id);
  return c.redirect("/#/", 302);
});

app.get("/me", requireUser, (c) => c.json({ user: publicUser(c.get("user")) }));

app.patch("/me", requireUser, async (c) => {
  const body = await c.req.json().catch(() => null);
  const name = typeof body?.name === "string" ? validName(body.name) : null;
  if (name === null) {
    return c.json({ error: "invalid_name" }, 400);
  }
  const user = c.get("user");
  await c.env.DB.prepare("UPDATE users SET name = ? WHERE id = ?").bind(name, user.id).run();
  return c.json({ user: publicUser({ ...user, name }) });
});

/** Barcha ma'lumotlarni o'chirish (maxfiylik huquqi). */
app.delete("/me", requireUser, async (c) => {
  const user = c.get("user");
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM progress WHERE user_id = ?").bind(user.id),
    c.env.DB.prepare("DELETE FROM teacher_usage WHERE user_id = ?").bind(user.id),
    c.env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id),
    c.env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id),
  ]);
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

/** Kurs xaritasi: bo'limlar, darslar, holati (ochiq/yopiq/o'tilgan, uyga vazifa). */
app.get("/course", async (c) => {
  const user = await currentUser(c);
  const progress = user ? await progressMap(c.env.DB, user.id) : new Map<string, ProgressRow>();
  let index = 0;
  const units = COURSE.map((u) => ({
    id: u.id,
    title: u.title,
    description: u.description,
    lessons: u.lessons.map((lesson) => {
      const p = progress.get(lesson.id);
      const i = index++;
      return {
        id: lesson.id,
        ...(lesson.kind ? { kind: lesson.kind } : {}),
        title: lesson.title,
        goal: lesson.goal,
        unlocked: isUnlocked(i, progress),
        completed: lessonPassed(p),
        bestScore: p?.best_score ?? null,
        // Natija eski (qisqaroq) dars uchun bo'lsa, o'sha paytdagi savollar soni ko'rsatiladi.
        total: p?.total ?? gradedExercises(lesson).length,
        homeworkDone: homeworkPassed(p),
        homeworkBest: p?.hw_best ?? null,
        homeworkTotal: lesson.homework.exercises.length,
      };
    }),
  }));
  return c.json({ units, user: user ? publicUser(user) : null });
});

/**
 * "Tushadigan so'zlar" o'yini uchun so'zlar: 1-darsdan foydalanuvchi yetib kelgan darsgacha (ochiq darslar).
 * Takrorlash testlari hisobga olinmaydi, chunki ularda yangi so'z yo'q.
 */
app.get("/game/words", requireUser, async (c) => {
  const progress = await progressMap(c.env.DB, c.get("user").id);
  const open = LESSONS.filter((lesson, i) => lesson.kind !== "review" && isUnlocked(i, progress));
  return c.json({ words: collectWords(open).map(({ en, uz, icon }) => ({ en, uz, icon })) });
});

app.get("/lessons/:id", requireUser, async (c) => {
  const r = await loadOpenLesson(c, c.req.param("id") ?? "");
  if ("error" in r) return r.error;
  return c.json({ lesson: publicLesson(r.lesson) });
});

/**
 * Javoblarni server baholaydi: mijoz yuborgan "ball"ga ishonilmaydi.
 * Birinchi muvaffaqiyatli o'tishda har to'g'ri javob 10 XP, takrorlashda 2 XP.
 */
app.post("/lessons/:id/submit", requireUser, async (c) => {
  const r = await loadOpenLesson(c, c.req.param("id") ?? "");
  if ("error" in r) return r.error;
  const answers = await readAnswers(c);
  if (!answers) return c.json({ error: "invalid_answers" }, 400);

  const user = c.get("user");
  const db = c.env.DB;
  const { score, total, results } = grade(gradedExercises(r.lesson), answers);
  const nowPassed = enough(score, total);
  const firstPass = nowPassed && !lessonPassed(r.prev);
  const xpGained = nowPassed ? score * (firstPass ? 10 : 2) : 0;
  const { streak, today } = nextStreak(user);

  await db.batch([
    db.prepare(
      `INSERT INTO progress (user_id, lesson_id, best_score, total, attempts, completed_at)
       VALUES (?, ?, ?, ?, 1, ?)
       ON CONFLICT(user_id, lesson_id) DO UPDATE SET
         -- Darsga yangi mashq qo'shilsa savollar soni o'zgaradi, shuning uchun foiz solishtiriladi:
         -- eng yaxshi natija o'z "total"i bilan saqlanadi va o'tilgan dars qayta yopilmaydi.
         best_score = CASE WHEN excluded.best_score * total >= best_score * excluded.total THEN excluded.best_score ELSE best_score END,
         total = CASE WHEN excluded.best_score * total >= best_score * excluded.total THEN excluded.total ELSE total END,
         attempts = attempts + 1,
         completed_at = excluded.completed_at`,
    ).bind(user.id, r.lesson.id, score, total, new Date().toISOString()),
    db.prepare(
      "UPDATE users SET xp = xp + ?, streak = ?, last_active_day = ? WHERE id = ?",
    ).bind(xpGained, streak, today, user.id),
  ]);

  return c.json({
    score, total, passed: nowPassed, xpGained, results,
    user: publicUser({ ...user, xp: user.xp + xpGained, streak, last_active_day: today }),
    homeworkUnlocked: nowPassed || homeworkOpen(user, r.lesson, r.prev),
  });
});

/** Uyga vazifa dars o'tilganda ochiladi. can_skip foydalanuvchi mashqlarni ishlamasdan ham kira oladi (testlardan tashqari). */
const homeworkOpen = (user: UserRow, lesson: Lesson, prev?: ProgressRow) =>
  lessonPassed(prev) || (!!user.can_skip && lesson.kind !== "review");

/** Uyga vazifa: dars o'tilgandan keyin ochiladi. */
app.get("/lessons/:id/homework", requireUser, async (c) => {
  const r = await loadOpenLesson(c, c.req.param("id") ?? "");
  if ("error" in r) return r.error;
  if (!homeworkOpen(c.get("user"), r.lesson, r.prev)) return c.json({ error: "lesson_not_passed" }, 403);
  return c.json({ lessonId: r.lesson.id, kind: r.lesson.kind, title: r.lesson.title, homework: publicHomework(r.lesson) });
});

app.post("/lessons/:id/homework/submit", requireUser, async (c) => {
  const r = await loadOpenLesson(c, c.req.param("id") ?? "");
  if ("error" in r) return r.error;
  if (!homeworkOpen(c.get("user"), r.lesson, r.prev)) return c.json({ error: "lesson_not_passed" }, 403);
  const answers = await readAnswers(c);
  if (!answers) return c.json({ error: "invalid_answers" }, 400);

  const user = c.get("user");
  const db = c.env.DB;
  const { score, total, results } = grade(r.lesson.homework.exercises, answers);
  const nowPassed = enough(score, total);
  const firstPass = nowPassed && !homeworkPassed(r.prev);
  const xpGained = nowPassed ? score * (firstPass ? 10 : 2) : 0;
  const { streak, today } = nextStreak(user);

  await db.batch([
    db.prepare(
      // Mashqlar o'tkazib yuborilgan bo'lsa bu dars uchun qator hali yo'q: u 0 ball bilan yaratiladi (dars o'tilgan sanalmaydi).
      `INSERT INTO progress (user_id, lesson_id, best_score, total, attempts, completed_at, hw_best, hw_total, hw_attempts)
       VALUES (?, ?, 0, ?, 0, ?, ?, ?, 1)
       ON CONFLICT(user_id, lesson_id) DO UPDATE SET
         hw_best = MAX(COALESCE(hw_best, 0), excluded.hw_best), hw_total = excluded.hw_total, hw_attempts = hw_attempts + 1`,
    ).bind(user.id, r.lesson.id, gradedExercises(r.lesson).length, new Date().toISOString(), score, total),
    db.prepare(
      "UPDATE users SET xp = xp + ?, streak = ?, last_active_day = ? WHERE id = ?",
    ).bind(xpGained, streak, today, user.id),
  ]);

  const next = LESSONS[r.index + 1];
  return c.json({
    score, total, passed: nowPassed, xpGained, results,
    user: publicUser({ ...user, xp: user.xp + xpGained, streak, last_active_day: today }),
    nextLessonId: nowPassed && next ? next.id : null,
  });
});

/**
 * AI ustoz (ElevenLabs agent) bilan suhbat boshlash.
 * API kalit faqat serverda turadi; brauzerga bir martalik signed URL beriladi.
 * Kredit sarfini cheklash uchun: dars ochiq bo'lishi shart va kuniga limit bor.
 */
// Talaffuz: kurs matnlari uchun ElevenLabs audio (KV'da keshlanadi). k = matn yoki "letter:A".
app.get("/tts", requireUser, async (c) => {
  const key = c.req.query("k") ?? "";
  if (!key || key.length > 200) return c.json({ error: "bad_request" }, 400);
  const r = await getAudio(c.env, key);
  if ("error" in r) return c.json({ error: r.error === "not_allowed" ? "not_found" : "tts_unavailable" }, r.error === "not_allowed" ? 404 : 503);
  return c.body(r.audio, 200, { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=2592000" });
});

// Yozma ustoz (Gemini). Har foydalanuvchiga soatiga cheklangan xabar.
export const TEACHER_CHAT_PER_HOUR = 60;
/** So'z so'rashda har javob bitta xabar: 446 so'zli testni ham bir o'tirishda tugatish mumkin bo'lsin. */
export const TEACHER_QUIZ_PER_HOUR = 500;
app.post("/teacher/chat", requireUser, requireVip, async (c) => {
  const body = await c.req.json().catch(() => null);
  const lessonId = typeof body?.lessonId === "string" ? body.lessonId : "";
  const r = await loadOpenLesson(c, lessonId);
  if ("error" in r) return r.error;
  const turns = cleanHistory(body?.messages);
  if (!turns) return c.json({ error: "bad_request" }, 400);
  const focus = readFocus(body?.focus);
  // So'z so'rash alohida va kattaroq limitga ega: oddiy chat limiti (60) 60 so'zli testga ham yetmaydi.
  const limited = focus === "homework"
    ? await hitRateLimit(c.env.DB, `quiz:${c.get("user").id}`, TEACHER_QUIZ_PER_HOUR)
    : await hitRateLimit(c.env.DB, `chat:${c.get("user").id}`, TEACHER_CHAT_PER_HOUR);
  if (limited) {
    return c.json({ error: "teacher_chat_limit" }, 429);
  }
  const res = await askGemini(c.env, r.lesson, turns, focus);
  if ("reply" in res) return c.json({ reply: res.reply });
  const status = res.error === "busy" ? 429 : res.error === "blocked" ? 422 : 503;
  return c.json({ error: `chat_${res.error}`, upstream: res.upstream }, status);
});

/**
 * Ovozli ustozga (ElevenLabs) uzatiladigan kontekst. Agent sozlamasi o'zgarmaydi:
 * uy vazifasi rejimida `lesson_words` o'rniga uy vazifasi so'zlari (talaffuzi bilan) beriladi,
 * nimani qilish kerakligini esa o'quvchining birinchi xabari aytadi.
 */
function voiceContext(lesson: Lesson, focus?: TeacherFocus): Record<string, string> {
  const ctx = teacherContext(lesson);
  if (focus !== "homework") return ctx;
  // Hammasi beriladi (446 tagacha so'z, ~13 ming belgi), aralash tartibda va raqamlangan.
  return { ...ctx, lesson_words: `Uy vazifasi so'zlari (${lesson.homework.memorize.length} ta, hammasini so'ra): ${quizWordsText(homeworkQuizWords(lesson))}`.slice(0, 20000) };
}

app.post("/teacher/session", requireUser, requireVip, async (c) => {
  if (!c.env.ELEVENLABS_API_KEY || !c.env.ELEVENLABS_AGENT_ID) {
    return c.json({ error: "teacher_unavailable", upstream: "kalit_yoq" }, 503);
  }
  const body = await c.req.json().catch(() => null);
  const lessonId = typeof body?.lessonId === "string" ? body.lessonId : "";
  const r = await loadOpenLesson(c, lessonId);
  if ("error" in r) return r.error;

  const user = c.get("user");
  const today = tashkentDay(new Date());
  const usage = await c.env.DB.prepare(
    `INSERT INTO teacher_usage (user_id, day, count) VALUES (?, ?, 1)
     ON CONFLICT(user_id, day) DO UPDATE SET count = count + 1
     RETURNING count`,
  ).bind(user.id, today).first<{ count: number }>();
  if ((usage?.count ?? 0) > TEACHER_SESSIONS_PER_DAY) {
    return c.json({ error: "teacher_daily_limit" }, 429);
  }

  const url = new URL("https://api.elevenlabs.io/v1/convai/conversation/get-signed-url");
  url.searchParams.set("agent_id", c.env.ELEVENLABS_AGENT_ID);
  const doFetch = c.env.FETCH ?? fetch;
  let res: Response;
  try {
    res = await doFetch(url.toString(), {
      headers: { "xi-api-key": c.env.ELEVENLABS_API_KEY.trim() },
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    console.error("elevenlabs signed url fetch error", e instanceof Error ? e.name : e);
    return c.json({ error: "teacher_unavailable", upstream: e instanceof Error && e.name === "TimeoutError" ? "timeout" : "network" }, 503);
  }
  if (!res.ok) {
    console.error("elevenlabs signed url failed", res.status);
    // Sababni aniq ko'rsatamiz (kalitning o'zi hech qachon qaytarilmaydi).
    const code = res.status === 401 ? "teacher_key_invalid"
      : res.status === 403 ? "teacher_key_permission"
      : res.status === 404 ? "teacher_agent_missing"
      : "teacher_unavailable";
    return c.json({ error: code, upstream: res.status }, 503);
  }
  const data = (await res.json().catch(() => null)) as { signed_url?: string } | null;
  if (!data?.signed_url?.startsWith("wss://")) return c.json({ error: "teacher_unavailable", upstream: "bad_response" }, 503);

  return c.json({
    signedUrl: data.signed_url,
    dynamicVariables: voiceContext(r.lesson, readFocus(body?.focus)),
    remainingToday: Math.max(0, TEACHER_SESSIONS_PER_DAY - (usage?.count ?? 0)),
  });
});
