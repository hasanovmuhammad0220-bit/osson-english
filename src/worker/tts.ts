/**
 * Talaffuz audio: ElevenLabs'ning inglizcha ovozi bilan oldindan generatsiya qilinadi.
 * Faqat kurs ichidagi matnlar (allowlist) ovozlanadi, har biri bir marta: natija KV'da saqlanadi,
 * keyingi so'rovlar kredit sarflamaydi.
 */
import { COURSE } from "../content/course";
import { ALPHABET } from "../content/alphabet";
import { sha256 } from "./security";

/** "Dean": aniq, sekin gapiradigan amerikacha o'qituvchi ovozi (ElevenLabs kutubxonasi). */
export const TTS_VOICE_ID = "hqsADTrqjrr0sI9LFcYV";
export const TTS_MODEL_ID = "eleven_multilingual_v2";
const TTS_TIMEOUT_MS = 10_000;
const MAX_AUDIO_BYTES = 512 * 1024;

/** Ovozlash mumkin bo'lgan matnlar: so'zlar, misollar, listen mashqlari va 26 harf. */
function buildAllowlist(): Map<string, string> {
  const map = new Map<string, string>();
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) o.forEach(walk);
    else if (o && typeof o === "object") {
      for (const [k, v] of Object.entries(o)) {
        if ((k === "en" || k === "audio") && typeof v === "string") map.set(v, v);
        else walk(v);
      }
    }
  };
  walk(COURSE);
  // Harflar: "A" so'rovi ElevenLabs'ga "A." bo'lib boradi, model uni harf nomi sifatida o'qiydi.
  for (const l of ALPHABET) map.set(`letter:${l.upper}`, `${l.upper}.`);
  return map;
}

let allowlist: Map<string, string> | null = null;
export function ttsText(key: string): string | null {
  allowlist ??= buildAllowlist();
  return allowlist.get(key) ?? null;
}

export interface TtsEnv {
  ELEVENLABS_API_KEY?: string;
  AUDIO?: KVNamespace;
  FETCH?: typeof fetch;
}

export type TtsResult = { audio: ArrayBuffer } | { error: "not_allowed" | "unavailable" };

export async function getAudio(env: TtsEnv, key: string): Promise<TtsResult> {
  const text = ttsText(key);
  if (!text) return { error: "not_allowed" };
  const kvKey = `v1:${TTS_VOICE_ID}:${await sha256(text)}`;
  const cached = await env.AUDIO?.get(kvKey, "arrayBuffer");
  if (cached) return { audio: cached };
  if (!env.ELEVENLABS_API_KEY) return { error: "unavailable" };

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${TTS_VOICE_ID}?output_format=mp3_44100_64`;
  let res: Response;
  try {
    res = await (env.FETCH ?? fetch)(url, {
      method: "POST",
      headers: { "xi-api-key": env.ELEVENLABS_API_KEY.trim(), "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id: TTS_MODEL_ID, voice_settings: { stability: 0.7, similarity_boost: 0.8 } }),
      signal: AbortSignal.timeout(TTS_TIMEOUT_MS),
    });
  } catch {
    return { error: "unavailable" };
  }
  if (!res.ok) {
    console.error("elevenlabs tts failed", res.status);
    return { error: "unavailable" };
  }
  const audio = await res.arrayBuffer();
  if (audio.byteLength === 0 || audio.byteLength > MAX_AUDIO_BYTES) return { error: "unavailable" };
  await env.AUDIO?.put(kvKey, audio);
  return { audio };
}
