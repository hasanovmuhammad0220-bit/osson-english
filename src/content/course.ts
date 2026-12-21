import type { Exercise, Lesson, Unit } from "./types";
import { isCorrect, normalizeAnswer } from "./answer";
import { PART1 } from "./part1";
import { PART2 } from "./part2";
import { PART3 } from "./part3";
import { REVIEWS, buildReview } from "./review";
import { SKILLS, gradedExercises } from "./skills";

export { normalizeAnswer, gradedExercises };

/** 20-darsdan boshlab darslarga eshitish va yozish mashqlarini (skills.ts) biriktiradi. */
const withSkills = (units: Unit[]): Unit[] =>
  units.map((u) => ({ ...u, lessons: u.lessons.map((x) => (SKILLS[x.id] ? { ...x, skills: SKILLS[x.id] } : x)) }));

/** Takrorlash testlari (REVIEWS) o'z darsidan keyin, o'sha dars turgan bo'limga qo'yiladi. */
function withReview(units: Unit[]): Unit[] {
  const lessons = units.flatMap((u) => u.lessons);
  return units.map((u) => {
    const out = [...u.lessons];
    for (const spec of REVIEWS) {
      let at = out.findIndex((x) => x.id === spec.after);
      if (at === -1) continue;
      // Shu darsdan keyin allaqachon test qo'yilgan bo'lsa (masalan 26-darsdan keyin m8), yangisi undan keyin turadi.
      while (out[at + 1]?.kind === "review") at++;
      out.splice(at + 1, 0, buildReview(spec, lessons.slice(spec.from - 1, spec.to)));
    }
    return { ...u, lessons: out };
  });
}

export const COURSE: Unit[] = withIcons(withReview(withSkills([...PART1, ...PART2, ...PART3])));

/** Darslar tartib bilan (ochilish tartibi shu). */
export const LESSONS: Lesson[] = COURSE.flatMap((u) => u.lessons);

export const PASS_RATIO = 0.7;

export function findLesson(id: string): { lesson: Lesson; index: number } | undefined {
  const index = LESSONS.findIndex((x) => x.id === id);
  return index === -1 ? undefined : { lesson: LESSONS[index], index };
}

export function gradeExercise(ex: Exercise, given: unknown): boolean {
  return isCorrect(ex as { answer: string; accept?: string[] }, given);
}

/** AI ustozga uzatiladigan dars konteksti (ElevenLabs dynamic variables). */
export function teacherContext(lesson: Lesson): Record<string, string> {
  return {
    lesson_title: lesson.title,
    lesson_grammar: `${lesson.grammar.topic}. ${lesson.grammar.explain.join(" ")}`.slice(0, 1500),
    lesson_words: (lesson.words.length ? lesson.words : lesson.homework.memorize).map((w) => `${w.en} (${w.uz})`).join(", ").slice(0, 800),
  };
}

/** Ustoz bitta suhbatda so'raydigan so'zlar soni (takrorlash testlarida so'z juda ko'p). */
export const QUIZ_WORDS = 20;

/**
 * Uy vazifasi so'zlari — ustoz so'rashi uchun.
 * Oddiy darsda hammasi (10–20 ta), takrorlash testida (105 yoki 446 ta) tasodifiy 20 tasi — har safar aralash tartibda.
 * `random` testlarda natijani bir xil qilish uchun almashtiriladi.
 */
export function homeworkQuizWords(lesson: Lesson, random: () => number = Math.random) {
  const all = lesson.homework.memorize;
  // Har safar aralashtiramiz: ustoz so'zlarni har gal boshqa tartibda so'raydi.
  // Fisher–Yates aralashtirish: har so'zning tanlanish ehtimoli teng.
  const copy = [...all];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, QUIZ_WORDS);
}

/** So'zlar ro'yxati matni: "apple [epl] — olma; ..." (ustozga uzatiladi). */
export const quizWordsText = (words: Lesson["words"]) => words.map((w) => `${w.en} [${w.say}] — ${w.uz}`).join("; ");

/**
 * Har bir so'z va grammatika misoliga rasm (3D) beradi:
 * - rasmi yo'q so'z kursdagi shu so'zning rasmini oladi;
 * - misol gapi ichidagi eng mos so'zning rasmini oladi (avval darsning o'z so'zlari).
 */
function withIcons(units: Unit[]): Unit[] {
  const global = new Map<string, string>();
  for (const u of units) for (const les of u.lessons) {
    for (const w of [...les.words, ...les.homework.memorize]) if (w.icon) global.set(w.en.toLowerCase(), w.icon);
  }
  const tokens = (s: string) => s.toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/).filter(Boolean);
  const pick = (sentence: string, own: Map<string, string>) => {
    const t = tokens(sentence);
    const byLen = (m: Map<string, string>) =>
      t.filter((x) => m.has(x)).sort((a, b) => b.length - a.length)[0];
    const hit = byLen(own) ?? byLen(global);
    return hit ? (own.get(hit) ?? global.get(hit)) : undefined;
  };
  return units.map((u) => ({
    ...u,
    lessons: u.lessons.map((les) => {
      const fill = (w: Lesson["words"][number]) => (w.icon ? w : { ...w, icon: global.get(w.en.toLowerCase()) });
      const words = les.words.map(fill);
      const own = new Map(words.filter((w) => w.icon).map((w) => [w.en.toLowerCase(), w.icon as string]));
      return {
        ...les,
        words,
        grammar: {
          ...les.grammar,
          examples: les.grammar.examples.map((ex) => (ex.icon ? ex : { ...ex, icon: pick(ex.en, own) })),
        },
        homework: { ...les.homework, memorize: les.homework.memorize.map(fill) },
      };
    }),
  }));
}
