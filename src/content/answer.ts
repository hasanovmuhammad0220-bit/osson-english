/**
 * Javoblarni solishtirish: bo'sh joy, katta-kichik harf, tinish belgilari
 * va apostrof turini (’ yoki ') hisobga olmaydi.
 */
export function normalizeAnswer(s: string): string {
  return s
    .normalize("NFC")
    .replace(/[‘’ʼʻ`]/g, "'")
    .replace(/[.,!?;:"]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/**
 * Qisqa shakllarni to'liq shaklga ochadi: "I'm" = "I am", "didn't" = "did not".
 * Faqat o'quvchi o'zi yozadigan javoblarda ishlatiladi: ikkala yozilishi ham to'g'ri.
 */
function expandContractions(s: string): string {
  return s
    .replace(/\b(can't|cannot)\b/g, "can not")
    .replace(/n't\b/g, " not")
    .replace(/\bi'm\b/g, "i am")
    .replace(/\b(you|we|they|what|where)'re\b/g, "$1 are")
    .replace(/\b(he|she|it|that|there|what|where|who|how)'s\b/g, "$1 is");
}

export function acceptedAnswers(ex: { answer: string; accept?: string[] }): string[] {
  return [ex.answer, ...(ex.accept ?? [])];
}

export function isCorrect(ex: { type?: string; answer: string; accept?: string[] }, given: unknown): boolean {
  if (typeof given !== "string" || given.length > 200) return false;
  const typed = ex.type === "write" || ex.type === "dictation";
  const norm = (s: string) => (typed ? expandContractions(normalizeAnswer(s)) : normalizeAnswer(s));
  const g = norm(given);
  return acceptedAnswers(ex).some((a) => norm(a) === g);
}
