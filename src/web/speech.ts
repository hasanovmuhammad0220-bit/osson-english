/**
 * Talaffuz: avval serverdagi ElevenLabs audio (haqiqiy inglizcha ovoz),
 * u bo'lmasa brauzerning o'z ovozi (Web Speech API) zaxira sifatida.
 */
export const speechSupported =
  typeof window !== "undefined" && ("speechSynthesis" in window || typeof Audio !== "undefined");

let current: HTMLAudioElement | null = null;

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "en-US" && /Google|Samantha|Microsoft/i.test(v.name)) ??
    voices.find((v) => v.lang === "en-US") ??
    voices.find((v) => v.lang.startsWith("en"))
  );
}

/** Brauzer ovozi. Gapirib bo'lganda Promise yakunlanadi (ketma-ket o'qish uchun kerak). */
function browserSpeak(text: string, slow: boolean): Promise<void> {
  if (!("speechSynthesis" in window)) return Promise.resolve();
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = slow ? 0.55 : 0.9;
  const voice = pickVoice();
  if (voice) u.voice = voice;
  return new Promise((resolve) => {
    // Ba'zi brauzerlarda "onend" kelmay qoladi, shuning uchun 5 soniyalik zaxira taymer.
    const timer = window.setTimeout(resolve, 5000);
    u.onend = u.onerror = () => {
      window.clearTimeout(timer);
      resolve();
    };
    synth.speak(u);
  });
}

/** Hozir yangrayotgan ovozni darhol to'xtatadi. */
export function stopSpeaking(): void {
  current?.pause();
  current = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

/** Audio ijro etiladi; tugaganda (yoki xatoda) Promise yakunlanadi. */
function play(key: string, fallback: string, slow: boolean): Promise<void> {
  current?.pause();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  const audio = new Audio(`/api/tts?k=${encodeURIComponent(key)}`);
  audio.playbackRate = slow ? 0.7 : 1;
  current = audio;
  return new Promise((resolve) => {
    const fail = () => {
      if (current === audio) browserSpeak(fallback, slow).then(resolve);
      else resolve();
    };
    audio.onended = () => resolve();
    audio.onpause = () => resolve(); // to'xtatilganda ham kutish tugasin
    audio.onerror = fail;
    audio.play().catch(fail);
  });
}

export function speak(text: string, slow = false): Promise<void> {
  return play(text, text, slow);
}

/** Harf nomi: server "A." ni ovozlaydi, zaxira ovoz uchun inglizcha yozilishi ("aitch") beriladi. */
export function speakLetter(upper: string, spoken: string): Promise<void> {
  return play(`letter:${upper}`, spoken, false);
}
