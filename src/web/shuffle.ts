/**
 * Aralashtirish (shuffle) yordamchilari.
 *
 * Maqsad: o'quvchi darsga yoki uy vazifasiga qaytib kirganda savollar,
 * javob variantlari va kartochkalar har safar boshqa tartibda chiqsin.
 * Mazmun o'zgarmaydi — faqat ketma-ketlik.
 *
 * Muhim: javoblar savolning `id`si bo'yicha yuboriladi va server ularni
 * `id` + matn bo'yicha tekshiradi. Shuning uchun tartibni almashtirish
 * baholashga hech qanday ta'sir qilmaydi.
 */

/** Fisher–Yates usuli: har bir tartibning chiqish ehtimoli teng. Asl massiv o'zgarmaydi. */
export function shuffle<T>(arr: readonly T[], random: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Ikki ro'yxat bir xil tartibdami. */
const sameOrder = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * Aralashtiradi va natija `avoid` tartibiga teng bo'lib qolmasligiga harakat qiladi
 * (ketma-ket ikki marta bir xil tartib chiqmasin). Bitta elementli ro'yxatda iloji yo'q.
 */
function shuffleAvoiding<T>(arr: readonly T[], key: (x: T) => string, avoid: readonly string[] | null, random: () => number): T[] {
  let out = shuffle(arr, random);
  for (let tries = 0; tries < 10 && avoid && arr.length > 1 && sameOrder(out.map(key), avoid); tries++) {
    out = shuffle(arr, random);
  }
  return out;
}

/**
 * "Gap tuzish" mashqidagi so'zlarni aralashtiradi, lekin tayyor to'g'ri gap bo'lib qolmasin:
 * - javob ma'lum bo'lsa (darsda) — aynan javob tartibi chiqmasin;
 * - javob yashirin bo'lsa (uy vazifasida) — bosh harfli so'z (gap boshi) birinchi turmasin.
 */
function shuffleOrderWords(words: readonly string[], answer: string | undefined, random: () => number): string[] {
  const looksSolved = (ws: string[]) => {
    if (answer !== undefined) return ws.join(" ").toLowerCase() === answer.toLowerCase();
    const caps = words.filter((w) => /^[A-Z]/.test(w) && w !== "I");
    return caps.length === 1 && ws[0] === caps[0];
  };
  let out = shuffle(words, random);
  for (let tries = 0; tries < 10 && words.length > 1 && looksSolved(out); tries++) out = shuffle(words, random);
  return out;
}

/** Bizga kerakli maydonlar: id va (bo'lsa) variantlar yoki so'zlar. Javob bo'lmasligi mumkin (uy vazifasi). */
type MixableExercise = { id: string; type: string; options?: string[]; words?: string[]; answer?: string };

/** Oxirgi marta chiqqan savollar tartibini eslab qolish (brauzer xotirasida). */
function lastOrder(storageKey: string): string[] | null {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as string[]) : null;
  } catch {
    return null; // xotira yopiq bo'lsa (masalan, maxfiy rejim) — shunchaki eslamaymiz
  }
}
function rememberOrder(storageKey: string, ids: string[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(ids));
  } catch {
    /* xotiraga yozib bo'lmasa, muhim emas */
  }
}

/**
 * Mashqlarni aralashtiradi:
 * 1) savollar tartibi (oldingi safargidan farqli bo'ladi),
 * 2) har bir savolning javob variantlari,
 * 3) "gap tuzish" so'zlari.
 *
 * `storageKey` — qaysi ro'yxat ekanini bildiradi, masalan "mix:lesson:l05".
 */
export function mixExercises<T extends MixableExercise>(exercises: readonly T[], storageKey: string, random: () => number = Math.random): T[] {
  const ordered = shuffleAvoiding(exercises, (e) => e.id, lastOrder(storageKey), random);
  rememberOrder(storageKey, ordered.map((e) => e.id));
  return mixInside(ordered, random);
}

/** Savollar tartibi saqlanadi (osondan qiyinga), faqat ichidagi variantlar va so'zlar aralashadi. */
export function mixInside<T extends MixableExercise>(exercises: readonly T[], random: () => number = Math.random): T[] {
  return exercises.map((ex) => {
    if (ex.options) return { ...ex, options: shuffle(ex.options, random) };
    if (ex.type === "order" && ex.words) return { ...ex, words: shuffleOrderWords(ex.words, ex.answer, random) };
    return ex;
  });
}

/** Kartochkalarni (so'zlarni) aralashtiradi — oldingi safargi tartib takrorlanmasin. */
export function mixCards<T extends { en: string }>(cards: readonly T[], storageKey: string, random: () => number = Math.random): T[] {
  const ordered = shuffleAvoiding(cards, (c) => c.en, lastOrder(storageKey), random);
  rememberOrder(storageKey, ordered.map((c) => c.en));
  return ordered;
}
