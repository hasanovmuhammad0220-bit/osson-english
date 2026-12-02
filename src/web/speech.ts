/**
 * Talaffuz: MVP'da brauzerning o'z ovozi (Web Speech API) ishlatiladi, bepul va kalitsiz.
 * Keyingi bosqichda ElevenLabs bilan oldindan yozilgan audio fayllarga almashtiriladi.
 */
export const speechSupported = typeof window !== "undefined" && "speechSynthesis" in window;

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "en-US" && /Google|Samantha|Microsoft/i.test(v.name)) ??
    voices.find((v) => v.lang === "en-US") ??
    voices.find((v) => v.lang.startsWith("en"))
  );
}

export function speak(text: string, slow = false): void {
  if (!speechSupported) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = slow ? 0.55 : 0.9;
  const voice = pickVoice();
  if (voice) u.voice = voice;
  synth.speak(u);
}
