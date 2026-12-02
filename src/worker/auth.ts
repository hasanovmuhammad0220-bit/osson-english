/**
 * Kirish tizimi yordamchilari: parol xeshi, email tekshiruvi, Google va Apple OAuth.
 * Maxfiy kalitlar faqat Worker secret'larida turadi (wrangler secret put).
 */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
const PBKDF2_ITERATIONS = 100_000; // Cloudflare Workers'dagi maksimal qiymat
const OAUTH_TIMEOUT_MS = 8000;

// --- base64url -------------------------------------------------------------

export function b64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const pad = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(pad);
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
}

/** Uzunligi bir xil bo'lmasa ham vaqt bo'yicha bir tekis taqqoslash. */
export function safeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

// --- Email va parol -------------------------------------------------------

export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const email = input.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/.test(email)) return null;
  return email;
}

export function validPassword(input: unknown): input is string {
  if (typeof input !== "string") return false;
  const len = [...input].length;
  return len >= PASSWORD_MIN && len <= PASSWORD_MAX;
}

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

/** Format: pbkdf2-sha256$<iterations>$<salt>$<hash>. Parol hech qachon ochiq saqlanmaydi. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${b64url(salt)}$${b64url(hash)}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  // Foydalanuvchi topilmasa ham xesh hisoblanadi: javob vaqti orqali email borligini bilib bo'lmasin.
  const parts = (stored ?? "").split("$");
  const ok = parts.length === 4 && parts[0] === "pbkdf2-sha256";
  const iterations = ok ? Number(parts[1]) : PBKDF2_ITERATIONS;
  const salt = ok ? fromB64url(parts[2]) : new Uint8Array(16);
  const hash = b64url(await pbkdf2(password, salt, iterations));
  return ok && safeEqual(hash, parts[3]);
}

// --- OAuth (Google, Apple) ------------------------------------------------

export type Provider = "google" | "apple";

export interface OAuthEnv {
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  APPLE_CLIENT_ID?: string;
  APPLE_TEAM_ID?: string;
  APPLE_KEY_ID?: string;
  APPLE_PRIVATE_KEY?: string;
}

export function providerEnabled(env: OAuthEnv, p: Provider): boolean {
  if (p === "google") return !!(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim());
  return !!(env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY);
}

export async function pkceChallenge(verifier: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return b64url(new Uint8Array(d));
}

export function authorizeUrl(env: OAuthEnv, p: Provider, redirectUri: string, state: string, challenge: string): string {
  if (p === "google") {
    const q = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID!.trim(), redirect_uri: redirectUri, response_type: "code",
      scope: "openid email", state, code_challenge: challenge, code_challenge_method: "S256",
      prompt: "select_account",
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
  }
  // Apple: scope so'ramaymiz, shunda javob oddiy GET (response_mode=query) bilan qaytadi.
  const q = new URLSearchParams({
    client_id: env.APPLE_CLIENT_ID!, redirect_uri: redirectUri, response_type: "code",
    response_mode: "query", state,
  });
  return `https://appleid.apple.com/auth/authorize?${q}`;
}

/** Apple client_secret: ES256 bilan imzolangan qisqa muddatli JWT. */
export async function appleClientSecret(env: OAuthEnv, now = Date.now()): Promise<string> {
  const pem = env.APPLE_PRIVATE_KEY!.replace(/\\n/g, "\n").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const key = await crypto.subtle.importKey(
    "pkcs8", fromB64url(pem.replace(/\+/g, "-").replace(/\//g, "_")),
    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"],
  );
  const enc = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const iat = Math.floor(now / 1000);
  const body = `${enc({ alg: "ES256", kid: env.APPLE_KEY_ID })}.${enc({
    iss: env.APPLE_TEAM_ID, iat, exp: iat + 300, aud: "https://appleid.apple.com", sub: env.APPLE_CLIENT_ID,
  })}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(body));
  return `${body}.${b64url(new Uint8Array(sig))}`;
}

export interface OAuthIdentity {
  sub: string;
  email: string | null;
}

function decodeJwtPayload(jwt: unknown): Record<string, unknown> | null {
  if (typeof jwt !== "string" || jwt.length > 8192) return null;
  const parts = jwt.split(".");
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(new TextDecoder().decode(fromB64url(parts[1])));
  } catch {
    return null;
  }
}

/**
 * Kodni tokenga almashtiradi va id_token'dan foydalanuvchini oladi.
 * id_token to'g'ridan-to'g'ri provayderning token manzilidan TLS orqali olinadi (OIDC Core 3.1.3.7),
 * shuning uchun imzo o'rniga iss/aud/exp tekshiriladi.
 */
export async function exchangeCode(
  env: OAuthEnv, p: Provider, code: string, redirectUri: string, verifier: string,
  doFetch: typeof fetch, now = Date.now(),
): Promise<OAuthIdentity | null> {
  const form = new URLSearchParams({ code, redirect_uri: redirectUri, grant_type: "authorization_code" });
  let url: string;
  if (p === "google") {
    url = "https://oauth2.googleapis.com/token";
    form.set("client_id", env.GOOGLE_CLIENT_ID!.trim());
    form.set("client_secret", env.GOOGLE_CLIENT_SECRET!.trim());
    form.set("code_verifier", verifier);
  } else {
    url = "https://appleid.apple.com/auth/token";
    form.set("client_id", env.APPLE_CLIENT_ID!);
    form.set("client_secret", await appleClientSecret(env, now));
  }
  let data: Record<string, unknown>;
  try {
    const res = await doFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: form.toString(),
      signal: AbortSignal.timeout(OAUTH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    data = await res.json();
  } catch {
    return null;
  }
  const claims = decodeJwtPayload(data.id_token);
  if (!claims) return null;
  const issOk = p === "google"
    ? claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com"
    : claims.iss === "https://appleid.apple.com";
  const aud = (p === "google" ? env.GOOGLE_CLIENT_ID : env.APPLE_CLIENT_ID)?.trim();
  const audOk = claims.aud === aud || (Array.isArray(claims.aud) && claims.aud.includes(aud));
  const expOk = typeof claims.exp === "number" && claims.exp * 1000 > now;
  if (!issOk || !audOk || !expOk || typeof claims.sub !== "string" || !claims.sub) return null;
  const verified = claims.email_verified === true || claims.email_verified === "true";
  return { sub: claims.sub, email: verified ? normalizeEmail(claims.email) : null };
}
