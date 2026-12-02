/** Ingliz alifbosi: 26 harf, inglizcha nomi (talaffuz uchun) va o'zbekcha taxminiy o'qilishi. */
export interface Letter {
  upper: string;
  lower: string;
  /** TTS uchun harf nomi (en-US ovozi shu matnni harf nomi kabi o'qiydi). */
  speak: string;
  /** O'zbek harflarida taxminiy o'qilishi. */
  say: string;
  vowel: boolean;
}

const raw: [string, string, string][] = [
  ["A", "ay", "ey"], ["B", "bee", "bi"], ["C", "see", "si"], ["D", "dee", "di"], ["E", "ee", "i"],
  ["F", "ef", "ef"], ["G", "gee", "ji"], ["H", "aitch", "eych"], ["I", "eye", "ay"], ["J", "jay", "jey"],
  ["K", "kay", "key"], ["L", "el", "el"], ["M", "em", "em"], ["N", "en", "en"], ["O", "oh", "ou"],
  ["P", "pee", "pi"], ["Q", "cue", "kyu"], ["R", "ar", "ar"], ["S", "ess", "es"], ["T", "tee", "ti"],
  ["U", "you", "yu"], ["V", "vee", "vi"], ["W", "double you", "dabl-yu"], ["X", "ex", "eks"],
  ["Y", "why", "uay"], ["Z", "zee", "zi (Britaniyada: zed)"],
];

export const ALPHABET: Letter[] = raw.map(([u, speak, say]) => ({
  upper: u, lower: u.toLowerCase(), speak, say, vowel: "AEIOU".includes(u),
}));
