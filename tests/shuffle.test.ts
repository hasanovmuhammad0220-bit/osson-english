import { beforeEach, describe, expect, it } from "vitest";
import { LESSONS } from "../src/content/course";
import { isCorrect } from "../src/content/answer";
import { mixCards, mixExercises, shuffle } from "../src/web/shuffle";

// Testlar Node'da ishlaydi — brauzerdagi localStorage o'rniga oddiy xotira.
beforeEach(() => {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
});

const lesson = LESSONS.find((l) => l.exercises.length >= 5 && l.exercises.some((e) => e.type === "order"))!;
const sortedIds = (xs: { id: string }[]) => xs.map((x) => x.id).sort();

describe("shuffle", () => {
  it("keeps every item", () => {
    expect(shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("never gives the same question order twice in a row", () => {
    let prev = mixExercises(lesson.exercises, "k").map((e) => e.id);
    for (let i = 0; i < 30; i++) {
      const next = mixExercises(lesson.exercises, "k").map((e) => e.id);
      expect(next).not.toEqual(prev);
      prev = next;
    }
  });

  it("keeps the same questions, options and correct answers", () => {
    for (let i = 0; i < 20; i++) {
      const mixed = mixExercises(lesson.exercises, "k");
      expect(sortedIds(mixed)).toEqual(sortedIds(lesson.exercises));
      for (const ex of mixed) {
        const orig = lesson.exercises.find((e) => e.id === ex.id)!;
        expect(ex.answer).toBe(orig.answer);
        if ("options" in ex && "options" in orig) {
          expect([...ex.options].sort()).toEqual([...orig.options].sort());
          expect(ex.options).toContain(ex.answer);
        }
        if (ex.type === "order" && orig.type === "order") {
          expect([...ex.words].sort()).toEqual([...orig.words].sort());
          // aralashtirilgan so'zlardan to'g'ri gapni tuzish mumkin va u to'g'ri deb baholanadi
          expect(isCorrect(ex, ex.answer)).toBe(true);
          expect(ex.words.join(" ").toLowerCase()).not.toBe(ex.answer.toLowerCase());
        }
      }
    }
  });

  it("mixes homework cards without losing any", () => {
    const cards = lesson.homework.memorize;
    const a = mixCards(cards, "c");
    const b = mixCards(cards, "c");
    expect(a.map((c) => c.en).sort()).toEqual(cards.map((c) => c.en).sort());
    expect(b.map((c) => c.en)).not.toEqual(a.map((c) => c.en));
  });
});
