import { beforeEach, describe, expect, it } from "vitest";
import { app, TEACHER_SESSIONS_PER_DAY } from "../src/worker/app";
import { LESSONS, gradedExercises, homeworkQuizWords, quizWordsText } from "../src/content/course";
import { isCorrect } from "../src/content/answer";
import { createTestD1 } from "./d1-shim";
import { ICONS_3D } from "../src/web/icons3d";
import { ALPHABET } from "../src/content/alphabet";

const BASE = "https://osson.test";
let env: Record<string, unknown>;

beforeEach(() => {
  env = { DB: createTestD1(), PASSWORD_LOGIN: "on" };
});

async function req(path: string, init: RequestInit & { cookie?: string } = {}) {
  const headers = new Headers(init.headers);
  if (init.cookie) headers.set("Cookie", init.cookie);
  if (init.body) headers.set("Content-Type", "application/json");
  return app.request(`${BASE}${path}`, { ...init, headers }, env);
}

let userCounter = 0;

/** Yangi foydalanuvchi ro'yxatdan o'tkazadi va sessiya cookie'sini qaytaradi. */
async function newSession(ip = "1.2.3.4", email = `user${++userCounter}@gmail.com`, password = "parol1234"): Promise<string> {
  const res = await req("/api/auth/register", {
    method: "POST", headers: { "CF-Connecting-IP": ip }, body: JSON.stringify({ email, password }),
  });
  expect(res.status).toBe(201);
  return cookieFrom(res);
}

function cookieFrom(res: Response): string {
  const set = res.headers.get("Set-Cookie")!;
  expect(set).toMatch(/HttpOnly/);
  expect(set).toMatch(/Secure/);
  expect(set).toMatch(/SameSite=Lax/);
  return set.split(";")[0];
}

const login = (email: string, password: string, ip = "1.2.3.4") =>
  req("/api/auth/login", { method: "POST", headers: { "CF-Connecting-IP": ip }, body: JSON.stringify({ email, password }) });

const lessonAnswers = (i: number) => Object.fromEntries(gradedExercises(LESSONS[i]).map((e) => [e.id, e.answer]));
const homeworkAnswers = (i: number) =>
  Object.fromEntries(LESSONS[i].homework.exercises.map((e) => [e.id, e.answer]));

const post = (cookie: string, path: string, body: unknown) =>
  req(path, { method: "POST", cookie, body: JSON.stringify(body) });

const submitLesson = (cookie: string, i: number, answers = lessonAnswers(i)) =>
  post(cookie, `/api/lessons/${LESSONS[i].id}/submit`, { answers });
const submitHomework = (cookie: string, i: number, answers = homeworkAnswers(i)) =>
  post(cookie, `/api/lessons/${LESSONS[i].id}/homework/submit`, { answers });

describe("content", () => {
  it("has 10 foundation lessons plus grammar lessons, each with grammar, words, exercises and homework", () => {
    expect(LESSONS.filter((l) => l.kind !== "review").length).toBeGreaterThanOrEqual(26);
    for (const lesson of LESSONS.filter((l) => l.kind !== "review")) {
      expect(lesson.grammar.explain.length).toBeGreaterThan(0);
      expect(lesson.grammar.examples.length).toBeGreaterThan(0);
      expect(lesson.words.length).toBeGreaterThanOrEqual(6);
      expect(lesson.exercises.length).toBeGreaterThanOrEqual(8);
      expect(lesson.homework.memorize.length).toBeGreaterThanOrEqual(10);
      expect(lesson.homework.exercises.length).toBeGreaterThanOrEqual(8);
    }
  });

  it("after lesson 10, homework gives at least 20 words that are new to the course", () => {
    const seen = new Set<string>();
    LESSONS.filter((l) => l.kind !== "review").forEach((lesson, i) => {
      const fresh = lesson.homework.memorize.filter((w) => !seen.has(w.en.toLowerCase()));
      if (i >= 10) {
        expect(lesson.homework.memorize.length, lesson.id).toBeGreaterThanOrEqual(20);
        expect(fresh.length, lesson.id).toBeGreaterThanOrEqual(20);
        expect(lesson.homework.exercises.length, lesson.id).toBeGreaterThanOrEqual(10);
      }
      for (const w of [...lesson.words, ...lesson.homework.memorize]) seen.add(w.en.toLowerCase());
    });
  });

  it.each([
    // Har 3 darsdan keyin kichik test (faqat o'sha 3 dars).
    ["m1", "l3", 0, 3],
    ["m2", "l6", 3, 6],
    ["m3", "l9", 6, 9],
    ["m4", "l13", 10, 13],
    ["m5", "l16", 13, 16],
    ["m6", "l19", 16, 19],
    ["m7", "l23", 20, 23],
    ["m8", "l26", 23, 26],
    // Har 10 darsdan keyin katta test.
    ["r1", "l10", 0, 10],
    ["r2", "l20", 10, 20],
    ["r3", "m8", 0, 26],
  ] as const)("puts review %s right after %s, covering every word of its lessons", (id, after, from, to) => {
    const i = LESSONS.findIndex((l) => l.id === id);
    expect(LESSONS[i - 1].id).toBe(after);
    const review = LESSONS[i];
    expect(review.kind).toBe("review");
    expect(review.exercises.length).toBeGreaterThanOrEqual(20);
    const own = LESSONS.filter((l) => l.kind !== "review").slice(from, to);
    const words = new Set(own.flatMap((l) => [...l.words, ...l.homework.memorize]).map((w) => w.en.toLowerCase()));
    expect(review.homework.memorize.map((w) => w.en.toLowerCase()).sort()).toEqual([...words].sort());
    // Har bir so'zga bitta savol.
    expect(review.homework.exercises.length).toBe(words.size);
    const asked = new Set(review.homework.exercises.map((e) =>
      e.type === "listen" ? e.audio : e.type === "write" ? e.answer : e.type === "choice" && e.prompt.includes("inglizcha") ? e.answer : e.type === "choice" ? e.prompt.match(/^"(.+)" so'zining/)?.[1] : undefined,
    ).map((s) => s?.toLowerCase()));
    expect([...words].filter((w) => !asked.has(w))).toEqual([]);
  });

  it("lesson 1 includes the 26-letter alphabet with 5 vowels", () => {
    expect(LESSONS[0].alphabet).toBe(true);
    expect(ALPHABET.map((l) => l.upper).join("")).toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    expect(ALPHABET.filter((l) => l.vowel).map((l) => l.upper)).toEqual(["A", "E", "I", "O", "U"]);
  });

  it("every word and grammar example has a 3D image", () => {
    for (const lesson of LESSONS.filter((l) => l.kind !== "review")) {
      for (const w of [...lesson.words, ...lesson.homework.memorize]) {
        expect(w.icon && ICONS_3D[w.icon], `${lesson.id}: ${w.en}`).toBeTruthy();
      }
      for (const ex of lesson.grammar.examples) expect(ex.icon && ICONS_3D[ex.icon], `${lesson.id}: ${ex.en}`).toBeTruthy();
    }
  });

  it("has unique exercise ids and every answer is achievable", () => {
    const ids = new Set<string>();
    for (const lesson of LESSONS) {
      for (const ex of [...gradedExercises(lesson), ...lesson.homework.exercises]) {
        expect(ids.has(ex.id), ex.id).toBe(false);
        ids.add(ex.id);
        if (ex.type === "order") {
          expect(ex.words.join(" ").split(" ").sort().join(" "), ex.id).toBe(ex.answer.split(" ").sort().join(" "));
        } else if (ex.type === "choice" || ex.type === "listen") {
          expect(ex.options, ex.id).toContain(ex.answer);
          expect(new Set(ex.options).size, ex.id).toBe(ex.options.length);
        }
      }
    }
  });

  it("accepts answers regardless of case, punctuation, apostrophe style and alternatives", () => {
    const ex = { answer: "I don't know", accept: ["I do not know"] };
    expect(isCorrect(ex, "i don’t know.")).toBe(true);
    expect(isCorrect(ex, "  I do  not know ")).toBe(true);
    expect(isCorrect(ex, "I know")).toBe(false);
    expect(isCorrect(ex, 42)).toBe(false);
  });
});

describe("eshitish va yozish (20-darsdan)", () => {
  const regular = LESSONS.filter((l) => l.kind !== "review");

  it("starts at lesson 20, exists in every later lesson and never gets shorter", () => {
    let prev = 0;
    regular.forEach((l, i) => {
      if (i < 19) return expect(l.skills, l.id).toBeUndefined();
      const { listening, writing } = l.skills!;
      expect(listening.length, l.id).toBeGreaterThanOrEqual(4);
      expect(writing.length, l.id).toBeGreaterThanOrEqual(4);
      expect(listening.every((e) => e.type === "listen" || e.type === "dictation"), l.id).toBe(true);
      expect(writing.every((e) => e.type === "write"), l.id).toBe(true);
      expect(listening.length + writing.length, l.id).toBeGreaterThanOrEqual(prev);
      prev = listening.length + writing.length;
    });
  });

  it("audio fits the TTS limit and gap answers are really in the audio", () => {
    for (const l of regular) for (const ex of l.skills?.listening ?? []) {
      if (ex.type !== "listen" && ex.type !== "dictation") continue;
      expect(ex.audio.length, ex.id).toBeLessThanOrEqual(200);
      if (ex.type === "dictation" && ex.gap) expect(ex.gap.split("___").length, ex.id).toBe(2);
      expect(isCorrect(ex, ex.answer), ex.id).toBe(true);
    }
  });

  it("accepts short and full forms in typed answers only", () => {
    const typed = { type: "write", answer: "I didn't see him" };
    expect(isCorrect(typed, "I did not see him.")).toBe(true);
    expect(isCorrect(typed, "I did see him")).toBe(false);
    expect(isCorrect({ type: "dictation", answer: "We are not going" }, "We aren’t going")).toBe(true);
    expect(isCorrect({ type: "write", answer: "She is ill" }, "She's ill")).toBe(true);
    expect(isCorrect({ type: "choice", answer: "I didn't" }, "I did not")).toBe(false);
  });

  it("a lesson passed before the new exercises stays passed after a weak replay", async () => {
    const cookie = await newSession();
    await submitLesson(cookie, 0);
    const user: any = await (env.DB as D1Database).prepare("SELECT id FROM users").first();
    // Yangi mashqlar qo'shilishidan oldingi natija: 8/8.
    await (env.DB as D1Database).prepare(
      "INSERT INTO progress (user_id, lesson_id, best_score, total, attempts, completed_at) VALUES (?, 'l20', 8, 8, 1, '')",
    ).bind(user.id).run();
    const l20 = async () => {
      const course: any = await (await req("/api/course", { cookie })).json();
      return course.units.flatMap((u: any) => u.lessons).find((l: any) => l.id === "l20");
    };
    expect(await l20()).toMatchObject({ completed: true, bestScore: 8, total: 8 });
    const i = LESSONS.findIndex((l) => l.id === "l20");
    await submitLesson(cookie, i, {});
    expect(await l20()).toMatchObject({ completed: true, bestScore: 8, total: 8 });
    await submitLesson(cookie, i);
    expect(await l20()).toMatchObject({ completed: true, bestScore: 16, total: 16 });
  });
});

describe("auth: email + password", () => {
  it("registers, keeps the session and returns the user", async () => {
    const cookie = await newSession("1.2.3.4", "Ali@Gmail.com");
    const me: any = await (await req("/api/me", { cookie })).json();
    expect(me.user).toMatchObject({ email: "ali@gmail.com", hasPassword: true, google: false, xp: 0 });
  });

  it("requires a valid email and a password of at least 8 characters", async () => {
    const reg = (body: unknown) => req("/api/auth/register", { method: "POST", body: JSON.stringify(body) });
    expect(((await (await reg({ email: "yaroqsiz", password: "parol1234" })).json()) as any).error).toBe("invalid_email");
    expect(((await (await reg({ email: "a@gmail.com", password: "1234567" })).json()) as any).error).toBe("weak_password");
    expect((await reg({ email: "a@gmail.com", password: 12345678 })).status).toBe(400);
    expect((await reg({ email: "a@gmail.com", password: "12345678" })).status).toBe(201);
  });

  it("rejects a duplicate email", async () => {
    await newSession("1.2.3.4", "same@gmail.com");
    const res = await req("/api/auth/register", { method: "POST", body: JSON.stringify({ email: "SAME@gmail.com", password: "boshqa1234" }) });
    expect(res.status).toBe(409);
  });

  it("stores only a salted hash of the password and of the session token", async () => {
    const cookie = await newSession("1.2.3.4", "h@gmail.com", "maxfiy-parol");
    const raw = (env.DB as any).raw;
    const u = raw.prepare("SELECT password_hash FROM users").get();
    expect(u.password_hash).toMatch(/^pbkdf2-sha256\$100000\$/);
    expect(u.password_hash).not.toContain("maxfiy-parol");
    const sess = raw.prepare("SELECT token_hash FROM sessions").get();
    expect(sess.token_hash).not.toBe(cookie.split("=")[1]);
  });

  it("logs in with the right password only, with the same error for unknown emails", async () => {
    await newSession("1.2.3.4", "k@gmail.com", "togri-parol");
    const bad = await login("k@gmail.com", "notogri-parol");
    const unknown = await login("yoq@gmail.com", "togri-parol");
    expect(bad.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(await bad.json()).toEqual(await unknown.json());
    const ok = await login("K@gmail.com", "togri-parol");
    expect(ok.status).toBe(200);
    expect((await req("/api/me", { cookie: cookieFrom(ok) })).status).toBe(200);
  });

  it("rate-limits password guessing per email", async () => {
    await newSession("1.2.3.4", "t@gmail.com", "togri-parol");
    for (let i = 0; i < 10; i++) expect((await login("t@gmail.com", `xato${i}xato`, `5.5.5.${i}`)).status).toBe(401);
    expect((await login("t@gmail.com", "togri-parol", "6.6.6.6")).status).toBe(429);
  });

  it("rate-limits registration per IP", async () => {
    for (let i = 0; i < 10; i++) await newSession("9.9.9.9");
    const res = await req("/api/auth/register", {
      method: "POST", headers: { "CF-Connecting-IP": "9.9.9.9" }, body: JSON.stringify({ email: "z@gmail.com", password: "parol1234" }),
    });
    expect(res.status).toBe(429);
  });

  it("logout ends the session on the server", async () => {
    const cookie = await newSession();
    expect((await req("/api/auth/logout", { method: "POST", cookie })).status).toBe(200);
    expect((await req("/api/me", { cookie })).status).toBe(401);
  });

  it("expired sessions are rejected", async () => {
    const cookie = await newSession();
    (env.DB as any).raw.prepare("UPDATE sessions SET expires_at = 1").run();
    expect((await req("/api/me", { cookie })).status).toBe(401);
  });

  it("rejects cross-origin writes", async () => {
    const body = JSON.stringify({ email: "o@gmail.com", password: "parol1234" });
    expect((await req("/api/auth/login", { method: "POST", body, headers: { Origin: "https://evil.example" } })).status).toBe(403);
    expect((await req("/api/auth/register", { method: "POST", body, headers: { Origin: "null" } })).status).toBe(403);
  });

  it("requires a session for protected routes", async () => {
    expect((await req("/api/me")).status).toBe(401);
    expect((await req(`/api/lessons/${LESSONS[0].id}`)).status).toBe(401);
    expect((await req("/api/me", { cookie: "osson_sid=forged" })).status).toBe(401);
    expect((await req("/api/session", { method: "POST" })).status).toBe(404);
  });

  it("sends security headers", async () => {
    const res = await req("/api/health");
    expect(res.headers.get("Content-Security-Policy")).toContain("default-src 'self'");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});

describe("auth: Google and Apple", () => {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const idToken = (claims: Record<string, unknown>) => `${b64({ alg: "RS256" })}.${b64(claims)}.sig`;
  const googleEnv = (claims: Record<string, unknown>) => {
    const calls: { url: string; body: string }[] = [];
    env.GOOGLE_CLIENT_ID = "gid.apps.googleusercontent.com";
    env.GOOGLE_CLIENT_SECRET = "gsecret";
    env.FETCH = async (url: string, init: RequestInit) => {
      calls.push({ url, body: String(init.body) });
      return new Response(JSON.stringify({ id_token: idToken(claims) }), { status: 200 });
    };
    return calls;
  };
  const okClaims = () => ({
    iss: "https://accounts.google.com", aud: "gid.apps.googleusercontent.com", sub: "g-123",
    email: "Ali@gmail.com", email_verified: true, exp: Math.floor(Date.now() / 1000) + 600,
  });

  async function startGoogle() {
    const res = await req("/api/auth/google/start");
    expect(res.status).toBe(302);
    const loc = new URL(res.headers.get("Location")!);
    expect(loc.host).toBe("accounts.google.com");
    expect(loc.searchParams.get("code_challenge_method")).toBe("S256");
    expect(loc.searchParams.get("redirect_uri")).toBe(`${BASE}/api/auth/google/callback`);
    return { state: loc.searchParams.get("state")!, cookie: res.headers.get("Set-Cookie")!.split(";")[0] };
  }

  it("by default offers only Google: password and Apple sign-in are switched off", async () => {
    delete env.PASSWORD_LOGIN;
    googleEnv(okClaims());
    expect(await (await req("/api/auth/providers")).json()).toEqual({ google: true, apple: false, password: false });
    const body = JSON.stringify({ email: "a@gmail.com", password: "parol1234" });
    expect((await req("/api/auth/register", { method: "POST", body })).status).toBe(404);
    expect((await req("/api/auth/login", { method: "POST", body })).status).toBe(404);
    Object.assign(env, { APPLE_CLIENT_ID: "a", APPLE_TEAM_ID: "b", APPLE_KEY_ID: "c", APPLE_PRIVATE_KEY: "d" });
    expect(((await (await req("/api/auth/providers")).json()) as any).apple).toBe(false);
    expect((await req("/api/auth/apple/start")).headers.get("Location")).toBe("/#/login?error=provider_disabled");
  });

  it("lists providers only when configured", async () => {
    expect(await (await req("/api/auth/providers")).json()).toEqual({ google: false, apple: false, password: true });
    googleEnv(okClaims());
    expect(await (await req("/api/auth/providers")).json()).toEqual({ google: true, apple: false, password: true });
    const res = await req("/api/auth/apple/start");
    expect(res.headers.get("Location")).toBe("/#/login?error=provider_disabled");
  });

  it("signs in with Google, using PKCE and keeping the secret on the server", async () => {
    const calls = googleEnv(okClaims());
    const { state, cookie } = await startGoogle();
    const res = await req(`/api/auth/google/callback?code=abc&state=${state}`, { cookie });
    expect(res.headers.get("Location")).toBe("/#/");
    expect(calls[0].url).toBe("https://oauth2.googleapis.com/token");
    expect(calls[0].body).toContain("code_verifier=");
    const session = res.headers.getSetCookie().find((x) => x.startsWith("osson_sid="))!.split(";")[0];
    const me: any = await (await req("/api/me", { cookie: session })).json();
    expect(me.user).toMatchObject({ email: "ali@gmail.com", google: true, hasPassword: false });

    // Ikkinchi kirish o'sha akkauntga tushadi.
    const again = await startGoogle();
    await req(`/api/auth/google/callback?code=abc&state=${again.state}`, { cookie: again.cookie });
    expect((env.DB as any).raw.prepare("SELECT COUNT(*) n FROM users").get().n).toBe(1);
  });

  it("rejects a wrong or missing state (login CSRF)", async () => {
    googleEnv(okClaims());
    const { cookie } = await startGoogle();
    expect((await req("/api/auth/google/callback?code=abc&state=boshqa", { cookie })).headers.get("Location"))
      .toBe("/#/login?error=oauth_state");
    expect((await req("/api/auth/google/callback?code=abc&state=x")).headers.get("Location"))
      .toBe("/#/login?error=oauth_state");
  });

  it("rejects tokens for another app or expired tokens", async () => {
    for (const bad of [{ aud: "boshqa-app" }, { exp: 1 }, { iss: "https://evil.example" }]) {
      googleEnv({ ...okClaims(), ...bad });
      const { state, cookie } = await startGoogle();
      const res = await req(`/api/auth/google/callback?code=abc&state=${state}`, { cookie });
      expect(res.headers.get("Location")).toBe("/#/login?error=oauth_failed");
    }
    expect((env.DB as any).raw.prepare("SELECT COUNT(*) n FROM users").get().n).toBe(0);
  });

  it("does not silently link Google to an existing password account", async () => {
    await newSession("1.2.3.4", "ali@gmail.com");
    googleEnv(okClaims());
    const { state, cookie } = await startGoogle();
    const res = await req(`/api/auth/google/callback?code=abc&state=${state}`, { cookie });
    expect(res.headers.get("Location")).toBe("/#/login?error=email_exists");
  });

  it("builds a signed Apple client secret", async () => {
    const { appleClientSecret } = await import("../src/worker/auth");
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const pkcs8 = Buffer.from(await crypto.subtle.exportKey("pkcs8", kp.privateKey)).toString("base64");
    const jwt = await appleClientSecret({
      APPLE_CLIENT_ID: "uz.osson.web", APPLE_TEAM_ID: "TEAM123", APPLE_KEY_ID: "KEY123",
      APPLE_PRIVATE_KEY: `-----BEGIN PRIVATE KEY-----\n${pkcs8}\n-----END PRIVATE KEY-----`,
    });
    const [h, p, sig] = jwt.split(".");
    expect(JSON.parse(Buffer.from(h, "base64url").toString())).toEqual({ alg: "ES256", kid: "KEY123" });
    expect(JSON.parse(Buffer.from(p, "base64url").toString())).toMatchObject({ iss: "TEAM123", sub: "uz.osson.web", aud: "https://appleid.apple.com" });
    const valid = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" }, kp.publicKey, Buffer.from(sig, "base64url"), new TextEncoder().encode(`${h}.${p}`),
    );
    expect(valid).toBe(true);
  });
});

describe("lessons", () => {
  it("unlocks only the first lesson for a new user", async () => {
    const cookie = await newSession();
    const data: any = await (await req("/api/course", { cookie })).json();
    const flat = data.units.flatMap((u: any) => u.lessons);
    expect(flat[0].unlocked).toBe(true);
    expect(flat.slice(1).every((l: any) => !l.unlocked)).toBe(true);
    expect((await req(`/api/lessons/${LESSONS[1].id}`, { cookie })).status).toBe(403);
    expect((await submitLesson(cookie, 1)).status).toBe(403);
  });

  it("does not send homework answers with the lesson", async () => {
    const cookie = await newSession();
    const data: any = await (await req(`/api/lessons/${LESSONS[0].id}`, { cookie })).json();
    expect(data.lesson.grammar.topic).toBeTruthy();
    expect(data.lesson.homework).toBeUndefined();
  });

  it("grades on the server and awards XP", async () => {
    const cookie = await newSession();
    const body: any = await (await submitLesson(cookie, 0)).json();
    expect(body.passed).toBe(true);
    expect(body.score).toBe(LESSONS[0].exercises.length);
    expect(body.xpGained).toBe(LESSONS[0].exercises.length * 10);
    expect(body.user.streak).toBe(1);
    expect(body.homeworkUnlocked).toBe(true);
  });

  it("does not pass or award XP below 70%", async () => {
    const cookie = await newSession();
    const first = LESSONS[0].exercises[0];
    const body: any = await (await submitLesson(cookie, 0, { [first.id]: first.answer })).json();
    expect(body.passed).toBe(false);
    expect(body.xpGained).toBe(0);
    expect(body.homeworkUnlocked).toBe(false);
  });

  it("gives reduced XP on replay and keeps the best score", async () => {
    const cookie = await newSession();
    await submitLesson(cookie, 0);
    const replay: any = await (await submitLesson(cookie, 0)).json();
    expect(replay.xpGained).toBe(LESSONS[0].exercises.length * 2);
    await submitLesson(cookie, 0, {});
    const course: any = await (await req("/api/course", { cookie })).json();
    expect(course.units[0].lessons[0].bestScore).toBe(LESSONS[0].exercises.length);
  });

  it("rejects malformed submissions", async () => {
    const cookie = await newSession();
    const url = `/api/lessons/${LESSONS[0].id}/submit`;
    expect((await req(url, { method: "POST", cookie, body: "not json" })).status).toBe(400);
    expect((await post(cookie, url, { answers: [] })).status).toBe(400);
    expect((await post(cookie, "/api/lessons/nope/submit", {})).status).toBe(404);
  });
});

describe("homework", () => {
  it("is locked until the lesson is passed", async () => {
    const cookie = await newSession();
    expect((await req(`/api/lessons/${LESSONS[0].id}/homework`, { cookie })).status).toBe(403);
    expect((await submitHomework(cookie, 0)).status).toBe(403);
  });

  it("is served without answers and graded on the server", async () => {
    const cookie = await newSession();
    await submitLesson(cookie, 0);
    const hw: any = await (await req(`/api/lessons/${LESSONS[0].id}/homework`, { cookie })).json();
    expect(hw.homework.memorize.length).toBeGreaterThanOrEqual(10);
    for (const ex of hw.homework.exercises) {
      expect(ex.answer).toBeUndefined();
      expect(ex.accept).toBeUndefined();
    }
    const res: any = await (await submitHomework(cookie, 0)).json();
    expect(res.passed).toBe(true);
    expect(res.nextLessonId).toBe(LESSONS[1].id);
  });

  it("the next lesson needs both the lesson and its homework", async () => {
    const cookie = await newSession();
    await submitLesson(cookie, 0);
    expect((await req(`/api/lessons/${LESSONS[1].id}`, { cookie })).status).toBe(403);
    await submitHomework(cookie, 0, {});
    expect((await req(`/api/lessons/${LESSONS[1].id}`, { cookie })).status).toBe(403);
    await submitHomework(cookie, 0);
    expect((await req(`/api/lessons/${LESSONS[1].id}`, { cookie })).status).toBe(200);
    const course: any = await (await req("/api/course", { cookie })).json();
    expect(course.units[0].lessons[0].homeworkDone).toBe(true);
  });

  it("the whole course can be completed in order", async () => {
    const cookie = await newSession();
    for (let i = 0; i < LESSONS.length; i++) {
      expect((await submitLesson(cookie, i)).status, LESSONS[i].id).toBe(200);
      expect((await submitHomework(cookie, i)).status, LESSONS[i].id).toBe(200);
    }
    const course: any = await (await req("/api/course", { cookie })).json();
    const flat = course.units.flatMap((u: any) => u.lessons);
    expect(flat.every((l: any) => l.completed && l.homeworkDone)).toBe(true);
  });

  it("lesson 11 opens only after both parts of the review test are passed", async () => {
    const cookie = await newSession("9.9.9.9");
    const r = LESSONS.findIndex((l) => l.id === "r1");
    for (let i = 0; i < r; i++) {
      await submitLesson(cookie, i);
      await submitHomework(cookie, i);
    }
    expect((await req(`/api/lessons/l11`, { cookie })).status).toBe(403);
    expect((await submitLesson(cookie, r)).status).toBe(200);
    const hw: any = await (await req(`/api/lessons/r1/homework`, { cookie })).json();
    expect(hw.kind).toBe("review");
    expect(hw.homework.exercises.every((e: any) => !("answer" in e))).toBe(true);
    expect((await req(`/api/lessons/l11`, { cookie })).status).toBe(403);
    const res: any = await (await submitHomework(cookie, r)).json();
    expect(res.nextLessonId).toBe("l11");
    expect((await req(`/api/lessons/l11`, { cookie })).status).toBe(200);
  });

  it("lesson 4 opens only after the 3-lesson test (m1) is passed", async () => {
    const cookie = await newSession("9.9.9.8");
    const m = LESSONS.findIndex((l) => l.id === "m1");
    for (let i = 0; i < m; i++) {
      await submitLesson(cookie, i);
      await submitHomework(cookie, i);
    }
    expect((await req(`/api/lessons/l4`, { cookie })).status).toBe(403);
    expect((await submitLesson(cookie, m)).status).toBe(200);
    const res: any = await (await submitHomework(cookie, m)).json();
    expect(res.nextLessonId).toBe("l4");
    expect((await req(`/api/lessons/l4`, { cookie })).status).toBe(200);
  });

  it("isolates progress between users", async () => {
    const a = await newSession("1.1.1.1");
    const b = await newSession("2.2.2.2");
    await submitLesson(a, 0);
    await submitHomework(a, 0);
    const course: any = await (await req("/api/course", { cookie: b })).json();
    expect(course.units[0].lessons[0].completed).toBe(false);
    expect(course.units[0].lessons[1].unlocked).toBe(false);
  });
});

describe("skipping exercises (can_skip)", () => {
  async function skipSession(): Promise<string> {
    const email = `skip${++userCounter}@gmail.com`;
    const cookie = await newSession("1.2.3.4", email);
    (env.DB as any).raw.prepare("UPDATE users SET can_skip = 1 WHERE email = ?").run(email);
    return cookie;
  }

  it("is off for regular users and on for flagged ones", async () => {
    const normal: any = await (await req("/api/me", { cookie: await newSession() })).json();
    const flagged: any = await (await req("/api/me", { cookie: await skipSession() })).json();
    expect(normal.user.canSkip).toBe(false);
    expect(flagged.user.canSkip).toBe(true);
  });

  it("opens and saves homework without the exercises, but does not mark the lesson as passed", async () => {
    const cookie = await skipSession();
    expect((await req(`/api/lessons/${LESSONS[0].id}/homework`, { cookie })).status).toBe(200);
    expect((await submitHomework(cookie, 0)).status).toBe(200);
    const course: any = await (await req("/api/course", { cookie })).json();
    expect(course.units[0].lessons[0]).toMatchObject({ homeworkDone: true, completed: false, bestScore: 0 });
  });

  it("a failed submit still leaves homework open", async () => {
    const cookie = await skipSession();
    const body: any = await (await post(cookie, `/api/lessons/${LESSONS[0].id}/submit`, { answers: {} })).json();
    expect(body).toMatchObject({ passed: false, homeworkUnlocked: true });
  });

  it("does not open part 2 of review tests", async () => {
    const cookie = await skipSession();
    const i = LESSONS.findIndex((l) => l.kind === "review");
    const { id } = (env.DB as any).raw.prepare("SELECT id FROM users ORDER BY created_at DESC, rowid DESC LIMIT 1").get();
    (env.DB as any).raw.prepare("INSERT INTO progress (user_id, lesson_id, best_score, total, attempts, completed_at) VALUES (?, ?, 0, 24, 0, '')").run(id, LESSONS[i].id);
    const res = await req(`/api/lessons/${LESSONS[i].id}/homework`, { cookie });
    expect(res.status).toBe(403);
    expect(((await res.json()) as any).error).toBe("lesson_not_passed");
  });
});

/** VIP foydalanuvchi: ro'yxatdan o'tkazib, bazada vip_until qo'yadi. */
async function vipSession(until = new Date(Date.now() + 30 * 86400_000).toISOString()): Promise<string> {
  const email = `vip${++userCounter}@gmail.com`;
  const cookie = await newSession("1.2.3.4", email);
  (env.DB as any).raw.prepare("UPDATE users SET vip_until = ? WHERE email = ?").run(until, email);
  return cookie;
}

describe("falling words game", () => {
  const gameWords = async (cookie: string) => {
    const res = await req("/api/game/words", { cookie });
    expect(res.status).toBe(200);
    return ((await res.json()) as { words: { en: string; uz: string; icon: string }[] }).words;
  };
  const wordsOf = (...ids: string[]) =>
    new Set(LESSONS.filter((l) => ids.includes(l.id)).flatMap((l) => [...l.words, ...l.homework.memorize]).map((w) => w.en.toLowerCase()));

  it("requires a session", async () => {
    expect((await req("/api/game/words")).status).toBe(401);
  });

  it("gives words from lesson 1 up to the lesson the learner has reached, without repeats", async () => {
    const cookie = await newSession();
    const names = (ws: { en: string }[]) => ws.map((w) => w.en.toLowerCase()).sort();
    expect(names(await gameWords(cookie))).toEqual([...wordsOf("l1")].sort());

    await submitLesson(cookie, 0);
    await submitHomework(cookie, 0);
    const words = await gameWords(cookie);
    expect(names(words)).toEqual([...wordsOf("l1", "l2")].sort());
    for (const w of words) expect(w.uz && ICONS_3D[w.icon], w.en).toBeTruthy();
  });

  it("picks up a lesson added to the course later, with no change to the game", async () => {
    const cookie = await newSession();
    await submitLesson(cookie, 0);
    await submitHomework(cookie, 0);
    const added = { ...LESSONS[1], id: "lnew", words: [{ en: "zebra", uz: "zebra", say: "zibra" }] };
    LESSONS.splice(1, 0, added);
    try {
      expect((await gameWords(cookie)).map((w) => w.en)).toContain("zebra");
    } finally {
      LESSONS.splice(1, 1);
    }
  });
});

describe("AI teacher", () => {
  const fakeFetch = (calls: string[]) =>
    (async (url: string, init?: RequestInit) => {
      calls.push(`${url} ${new Headers(init?.headers).get("xi-api-key")}`);
      return new Response(JSON.stringify({ signed_url: "wss://api.elevenlabs.io/v1/convai/conversation?agent_id=x&conversation_signature=s" }));
    }) as unknown as typeof fetch;

  it("is VIP-only: regular users get vip_required, expired VIP too", async () => {
    env = { ...env, ELEVENLABS_API_KEY: "k", ELEVENLABS_AGENT_ID: "a", FETCH: fakeFetch([]) };
    const cookie = await newSession();
    const res = await post(cookie, "/api/teacher/session", { lessonId: "l1" });
    expect(res.status).toBe(403);
    expect(((await res.json()) as any).error).toBe("vip_required");
    expect(((await (await req("/api/me", { cookie })).json()) as any).user.vip).toBe(false);
    const expired = await vipSession(new Date(Date.now() - 1000).toISOString());
    expect((await post(expired, "/api/teacher/session", { lessonId: "l1" })).status).toBe(403);
    const vip = await vipSession();
    expect(((await (await req("/api/me", { cookie: vip })).json()) as any).user.vip).toBe(true);
    expect((await post(vip, "/api/teacher/session", { lessonId: "l1" })).status).toBe(200);
  });

  it("is unavailable without server configuration", async () => {
    const cookie = await vipSession();
    const res = await post(cookie, "/api/teacher/session", { lessonId: LESSONS[0].id });
    expect(res.status).toBe(503);
  });

  it("returns a signed URL and lesson context, keeping the key on the server", async () => {
    const calls: string[] = [];
    env = { ...env, ELEVENLABS_API_KEY: "secret-key", ELEVENLABS_AGENT_ID: "agent_x", FETCH: fakeFetch(calls) };
    const cookie = await vipSession();
    const res = await post(cookie, "/api/teacher/session", { lessonId: LESSONS[0].id });
    expect(res.status).toBe(200);
    const body: any = await res.json();
    expect(body.signedUrl).toMatch(/^wss:\/\//);
    expect(body.dynamicVariables.lesson_title).toBe(LESSONS[0].title);
    expect(JSON.stringify(body)).not.toContain("secret-key");
    expect(calls[0]).toContain("agent_id=agent_x");
    expect(calls[0]).toContain("secret-key");
  });

  it("requires a session and an unlocked lesson", async () => {
    env = { ...env, ELEVENLABS_API_KEY: "k", ELEVENLABS_AGENT_ID: "a", FETCH: fakeFetch([]) };
    expect((await req("/api/teacher/session", { method: "POST", body: JSON.stringify({ lessonId: "l1" }) })).status).toBe(401);
    const cookie = await vipSession();
    expect((await post(cookie, "/api/teacher/session", { lessonId: LESSONS[3].id })).status).toBe(403);
  });

  it("enforces a daily limit per user", async () => {
    env = { ...env, ELEVENLABS_API_KEY: "k", ELEVENLABS_AGENT_ID: "a", FETCH: fakeFetch([]) };
    const cookie = await vipSession();
    for (let i = 0; i < TEACHER_SESSIONS_PER_DAY; i++) {
      expect((await post(cookie, "/api/teacher/session", { lessonId: "l1" })).status).toBe(200);
    }
    expect((await post(cookie, "/api/teacher/session", { lessonId: "l1" })).status).toBe(429);
  });
});

describe("yozma ustoz (Gemini)", () => {
  const gemini = (calls: { url: string; key: string | null; body: any }[], reply = "Salom! Bugun 'hello' so'zini o'rganamiz.", status = 200) =>
    (async (url: string, init: RequestInit) => {
      calls.push({ url, key: new Headers(init.headers).get("x-goog-api-key"), body: JSON.parse(String(init.body)) });
      return new Response(JSON.stringify(status === 200 ? { candidates: [{ content: { parts: [{ text: reply }] } }] } : { error: {} }), { status });
    }) as unknown as typeof fetch;

  it("answers VIP users with lesson context, keeping the key on the server", async () => {
    const calls: { url: string; key: string | null; body: any }[] = [];
    env = { ...env, GEMINI_API_KEY: " g-key ", FETCH: gemini(calls) };
    const cookie = await vipSession();
    const res = await post(cookie, "/api/teacher/chat", {
      lessonId: "l1", messages: [{ role: "teacher", text: "Salom" }, { role: "user", text: "Hello nima degani?" }],
    });
    expect(res.status).toBe(200);
    const body: any = await res.json();
    expect(body.reply).toContain("hello");
    expect(JSON.stringify(body)).not.toContain("g-key");
    expect(calls[0].key).toBe("g-key");
    expect(calls[0].url).toContain("generativelanguage.googleapis.com");
    expect(calls[0].body.systemInstruction.parts[0].text).toContain(LESSONS[0].title);
    expect(calls[0].body.contents[0].role).toBe("user");
    expect(calls[0].body.contents.at(-1).parts[0].text).toBe("Hello nima degani?");
  });

  it("refuses non-VIP users, bad history and reports a bad key", async () => {
    env = { ...env, GEMINI_API_KEY: "g", FETCH: gemini([], "", 403) };
    const regular = await newSession();
    expect((await post(regular, "/api/teacher/chat", { lessonId: "l1", messages: [{ role: "user", text: "hi" }] })).status).toBe(403);
    const vip = await vipSession();
    expect((await post(vip, "/api/teacher/chat", { lessonId: "l1", messages: [] })).status).toBe(400);
    expect((await post(vip, "/api/teacher/chat", { lessonId: "l1", messages: [{ role: "system", text: "x" }] })).status).toBe(400);
    const bad = await post(vip, "/api/teacher/chat", { lessonId: "l1", messages: [{ role: "user", text: "hi" }] });
    expect(bad.status).toBe(503);
    expect(((await bad.json()) as any).error).toBe("chat_key_invalid");
  });

  it("falls back to the next model when one is not found (404)", async () => {
    const urls: string[] = [];
    env = { ...env, GEMINI_API_KEY: "g", FETCH: (async (url: string) => {
      urls.push(url);
      if (urls.length === 1) return new Response("{}", { status: 404 });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Javob" }] } }] }));
    }) as unknown as typeof fetch };
    const vip = await vipSession();
    const res = await post(vip, "/api/teacher/chat", { lessonId: "l1", messages: [{ role: "user", text: "hi" }] });
    expect(res.status).toBe(200);
    expect(urls[0]).toContain("gemini-3.8-flash");
    expect(urls[1]).toContain("gemini-3.6-flash");
  });

  it("quizzes homework words when opened from homework (focus=homework)", async () => {
    const calls: { url: string; key: string | null; body: any }[] = [];
    env = { ...env, GEMINI_API_KEY: "g", FETCH: gemini(calls) };
    const vip = await vipSession();
    const msgs = [{ role: "user", text: "So'zlarni so'rang" }];
    expect((await post(vip, "/api/teacher/chat", { lessonId: "l1", messages: msgs, focus: "homework" })).status).toBe(200);
    const prompt: string = calls[0].body.systemInstruction.parts[0].text;
    expect(prompt).toContain("UY VAZIFASI SO'ZLARINI SO'RAYAPSAN");
    expect(prompt).toContain(`BARCHA ${LESSONS[0].homework.memorize.length} ta so'zni`);
    for (const w of LESSONS[0].homework.memorize) expect(prompt).toContain(`${w.en} [${w.say}] — ${w.uz}`);
    // Oddiy chat va noma'lum focus: so'rash rejimi yo'q.
    await post(vip, "/api/teacher/chat", { lessonId: "l1", messages: msgs, focus: "hack" });
    expect(calls[1].body.systemInstruction.parts[0].text).not.toContain("SO'RAYAPSAN");
  });

  it("gives the voice teacher all homework words, also for big reviews", async () => {
    const signed = (async () => new Response(JSON.stringify({ signed_url: "wss://x" }))) as unknown as typeof fetch;
    env = { ...env, ELEVENLABS_API_KEY: "k", ELEVENLABS_AGENT_ID: "a", FETCH: signed };
    const vip = await vipSession();
    const body: any = await (await post(vip, "/api/teacher/session", { lessonId: "l1", focus: "homework" })).json();
    expect(body.dynamicVariables.lesson_words).toContain("Uy vazifasi so'zlari");
    for (const w of LESSONS[0].homework.memorize) expect(body.dynamicVariables.lesson_words).toContain(w.uz);
    const plain: any = await (await post(vip, "/api/teacher/session", { lessonId: "l1" })).json();
    expect(plain.dynamicVariables.lesson_words).not.toContain("Uy vazifasi");
    const review = LESSONS.find((l) => l.homework.memorize.length > 400)!;
    const picked = homeworkQuizWords(review);
    expect(picked).toHaveLength(review.homework.memorize.length);
    expect(new Set(picked)).toEqual(new Set(review.homework.memorize));
    expect(quizWordsText(picked).length).toBeLessThan(20000); // hammasi ovozli ustozga sig'adi
    expect(quizWordsText(picked.slice(0, 2))).toMatch(/^1\. .+; 2\. /);
    expect(homeworkQuizWords(LESSONS[0])).toHaveLength(LESSONS[0].homework.memorize.length);
  });

  it("says when the Gemini key is missing", async () => {
    const vip = await vipSession();
    const res = await post(vip, "/api/teacher/chat", { lessonId: "l1", messages: [{ role: "user", text: "hi" }] });
    expect(res.status).toBe(503);
    expect(((await res.json()) as any).upstream).toBe("kalit_yoq");
  });
});

describe("profile", () => {
  it("validates and updates the name", async () => {
    const cookie = await newSession();
    const ok = await req("/api/me", { method: "PATCH", cookie, body: JSON.stringify({ name: "Ali" }) });
    expect(((await ok.json()) as any).user.name).toBe("Ali");
    expect((await req("/api/me", { method: "PATCH", cookie, body: JSON.stringify({ name: "<script>" }) })).status).toBe(400);
    expect((await req("/api/me", { method: "PATCH", cookie, body: JSON.stringify({ name: "x".repeat(31) }) })).status).toBe(400);
  });

  it("deletes all user data", async () => {
    const cookie = await newSession();
    await submitLesson(cookie, 0);
    expect((await req("/api/me", { method: "DELETE", cookie })).status).toBe(200);
    const raw = (env.DB as any).raw;
    expect(raw.prepare("SELECT COUNT(*) n FROM users").get().n).toBe(0);
    expect(raw.prepare("SELECT COUNT(*) n FROM progress").get().n).toBe(0);
    expect(raw.prepare("SELECT COUNT(*) n FROM sessions").get().n).toBe(0);
    expect((await req("/api/me", { cookie })).status).toBe(401);
  });
});

describe("talaffuz audio (ElevenLabs TTS)", () => {
  function memKV() {
    const m = new Map<string, ArrayBuffer>();
    return {
      store: m,
      get: async (k: string) => m.get(k) ?? null,
      put: async (k: string, v: ArrayBuffer) => { m.set(k, v); },
    };
  }

  it("generates course audio once, then serves it from KV without spending credits", async () => {
    const cookie = await newSession();
    const kv = memKV();
    const calls: { url: string; body: string; key: string | null }[] = [];
    env = {
      ...env, ELEVENLABS_API_KEY: " key-1 ", AUDIO: kv,
      FETCH: async (url: string, init: RequestInit) => {
        calls.push({ url, body: String(init.body), key: new Headers(init.headers).get("xi-api-key") });
        return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "Content-Type": "audio/mpeg" } });
      },
    };
    const word = LESSONS[0].words[0].en;
    for (let i = 0; i < 2; i++) {
      const res = await req(`/api/tts?k=${encodeURIComponent(word)}`, { cookie });
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("audio/mpeg");
      expect(res.headers.get("Cache-Control")).toMatch(/private/);
      expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    }
    expect(calls).toHaveLength(1);
    expect(calls[0].key).toBe("key-1");
    expect(calls[0].url).toMatch(/^https:\/\/api\.elevenlabs\.io\/v1\/text-to-speech\//);
    expect(JSON.parse(calls[0].body).text).toBe(word);
    expect(kv.store.size).toBe(1);
  });

  it("speaks letters as the letter itself and refuses text outside the course", async () => {
    const cookie = await newSession();
    const bodies: string[] = [];
    env = {
      ...env, ELEVENLABS_API_KEY: "k", AUDIO: memKV(),
      FETCH: async (_u: string, init: RequestInit) => { bodies.push(String(init.body)); return new Response(new Uint8Array([9])); },
    };
    expect((await req("/api/tts?k=letter%3AH", { cookie })).status).toBe(200);
    expect(JSON.parse(bodies[0]).text).toBe("H.");
    expect((await req(`/api/tts?k=${encodeURIComponent("say something rude")}`, { cookie })).status).toBe(404);
    expect((await req("/api/tts?k=letter%3Ah", { cookie })).status).toBe(404);
    expect(bodies).toHaveLength(1);
  });

  it("requires sign-in and reports a missing key", async () => {
    expect((await req("/api/tts?k=letter%3AA")).status).toBe(401);
    const cookie = await newSession();
    env = { ...env, AUDIO: memKV() };
    expect((await req("/api/tts?k=letter%3AA", { cookie })).status).toBe(503);
  });
});
