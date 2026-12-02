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

export function acceptedAnswers(ex: { answer: string; accept?: string[] }): string[] {
  return [ex.answer, ...(ex.accept ?? [])];
}

export function isCorrect(ex: { answer: string; accept?: string[] }, given: unknown): boolean {
  if (typeof given !== "string" || given.length > 200) return false;
  const g = normalizeAnswer(given);
  return acceptedAnswers(ex).some((a) => normalizeAnswer(a) === g);
}
