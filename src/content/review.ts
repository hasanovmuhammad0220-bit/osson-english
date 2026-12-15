import type { Exercise, Lesson, Word } from "./types";
import { c, l, o, w } from "./build";

/**
 * Takrorlash testi (1–10-darslardan keyin).
 * 1-qism: grammatika testi (dars mashqlari kabi, bittadan, javob darhol ko'rinadi).
 * 2-qism: so'zlar testi — 1–10-darslardagi BARCHA so'zlar (uyga vazifa mexanizmi orqali, javoblarni server tekshiradi).
 * Ikkala qismdan kamida 70% olinsa, 11-dars ochiladi.
 */

const grammarTest: Exercise[] = [
  c("r1e1", "Bo'sh joy: ___ orange", ["a", "an"], "an"),
  c("r1e2", "Bo'sh joy: ___ book", ["a", "an"], "a"),
  o("r1e3", "Tuzing: \"Mening ismim Aziz.\"", ["name", "Aziz", "is", "My"], "My name is Aziz"),
  c("r1e4", "\"sizning ismingiz\" inglizcha qanday?", ["my name", "your name", "his name"], "your name"),
  c("r1e5", "To'g'risini tanlang: \"to'rtta mushuk\"", ["four cat", "four cats", "a four cats"], "four cats"),
  o("r1e6", "Tuzing: \"Men yetti yoshdaman.\"", ["seven", "am", "I"], "I am seven"),
  c("r1e7", "To'g'risini tanlang: \"qizil olma\"", ["an apple red", "a red apple", "a apple red"], "a red apple"),
  c("r1e8", "To'g'risini tanlang: \"ko'k mashinalar\"", ["blue cars", "blues cars", "blues car"], "blue cars"),
  c("r1e9", "Bo'sh joy: I ___ a student.", ["am", "is", "are"], "am"),
  c("r1e10", "Bo'sh joy: They ___ tired.", ["am", "is", "are"], "are"),
  c("r1e11", "Inkorni tanlang: \"Biz band emasmiz.\"", ["We not busy", "We are not busy", "We is not busy"], "We are not busy"),
  c("r1e12", "\"uning (ayolning) onasi\"", ["his mother", "her mother", "she mother"], "her mother"),
  c("r1e13", "\"bizning oilamiz\"", ["our family", "their family", "we family"], "our family"),
  c("r1e14", "Bo'sh joy: ___ is my brother.", ["He", "She", "It"], "He"),
  o("r1e15", "Savol tuzing: \"U (ayol) shifokormi?\"", ["a doctor", "she", "Is"], "Is she a doctor"),
  c("r1e16", "\"Is he a teacher?\" — qisqa inkor javob:", ["No, he isn't", "No, he not", "No, he aren't"], "No, he isn't"),
  o("r1e17", "Tuzing: \"Men choyni yoqtiraman.\"", ["tea", "like", "I"], "I like tea"),
  c("r1e18", "Inkorni tanlang: \"Men qahvani yoqtirmayman.\"", ["I not like coffee", "I don't like coffee", "I am not like coffee"], "I don't like coffee"),
  c("r1e19", "To'g'risini tanlang: \"dushanba kuni\"", ["on Monday", "in Monday", "Monday on"], "on Monday"),
  c("r1e20", "To'g'risini tanlang: \"Bugun yakshanba.\"", ["Today is Sunday", "On today is Sunday", "Today Sunday is"], "Today is Sunday"),
  c("r1e21", "\"Qayerda?\" inglizcha qanday?", ["What", "Where", "Who", "How"], "Where"),
  o("r1e22", "Savol tuzing: \"Sumkam qayerda?\"", ["my bag", "is", "Where"], "Where is my bag"),
  o("r1e23", "Savol tuzing: \"Qayerdansiz?\"", ["from", "you", "are", "Where"], "Where are you from"),
  l("r1e24", "How are you?", ["Qalaysiz?", "Kimsiz?", "Qayerdasiz?"], "Qalaysiz?"),
  c("r1e25", "\"Who is she?\" nima degani?", ["U kim?", "U qayerda?", "U qanday?"], "U kim?"),
];

const summary = [
  "1-dars: a / an — unli tovushdan oldin \"an\": an apple, an egg; qolganida \"a\": a book.",
  "2-dars: my (mening), your (sizning): \"My name is Aziz.\" \"What is your name?\"",
  "3-dars: ko'plikda -s: one cat → two cats. Yosh: \"How old are you? — I am ten.\"",
  "4-dars: sifat otdan oldin keladi va ko'plikda o'zgarmaydi: a red apple, red apples. \"It is red.\"",
  "5-dars: I am, you / we / they are. Inkor: \"I am not tired.\" Qisqasi: I'm, you're, aren't.",
  "6-dars: egalik: my, your, his (erkak), her (ayol), our, their: my mother, their house.",
  "7-dars: he / she / it + is. Savol: \"Is she a doctor?\" — \"Yes, she is. / No, she isn't.\"",
  "8-dars: gap tartibi: kim + nima qiladi + nimani: \"I like tea.\" Inkor: \"I don't like coffee.\"",
  "9-dars: hafta kunlari katta harf bilan, oldidan \"on\": on Monday. today / tomorrow oldidan \"on\" yo'q.",
  "10-dars: What, Where, Who, How + is / are: \"Where is my bag?\" \"Where are you from?\"",
];

/** Oddiy, takrorlanadigan "tasodifiy" sonlar: test har safar bir xil chiqadi (server va brauzer bir xil ko'radi). */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** "Salom (do'stona)" va "Salom" bir xil ma'no deb hisoblanadi — variantlarda ikkalasi chiqmasligi uchun. */
const core = (uz: string) => uz.replace(/\s*\(.*?\)\s*/g, "").trim().toLowerCase();

/** 1–10-darslardagi barcha so'zlar (takrorlanmasdan). */
export function collectWords(lessons: Lesson[]): Word[] {
  const seen = new Map<string, Word>();
  for (const les of lessons) {
    for (const wd of [...les.words, ...les.homework.memorize]) {
      const key = wd.en.toLowerCase();
      if (!seen.has(key)) seen.set(key, wd);
    }
  }
  return [...seen.values()];
}

/**
 * Har bir so'zga bitta savol: navbat bilan
 * inglizcha → o'zbekcha tanlash, o'zbekcha → inglizcha tanlash, eshitib tanlash va yozish.
 */
export function vocabularyTest(words: Word[]): Exercise[] {
  const rnd = seeded(2026);
  const order = shuffle(words, rnd);
  return order.map((wd, i) => {
    const id = `r1h${i + 1}`;
    const others = shuffle(
      words.filter((x) => x.en.toLowerCase() !== wd.en.toLowerCase() && core(x.uz) !== core(wd.uz)),
      rnd,
    ).slice(0, 3);
    const kind = i % 4;
    if (kind === 1) {
      return c(id, `"${wd.uz}" inglizcha qanday?`, shuffle([wd.en, ...others.map((x) => x.en)], rnd), wd.en);
    }
    if (kind === 2) {
      return l(id, wd.en, shuffle([wd.uz, ...others.map((x) => x.uz)], rnd), wd.uz);
    }
    if (kind === 3 && wd.en.length <= 12) {
      // Ma'nosi bir xil boshqa so'zlar ham to'g'ri hisoblanadi (masalan "yaxshi": good / fine).
      const same = words.filter((x) => x !== wd && core(x.uz) === core(wd.uz)).map((x) => x.en);
      return w(id, `Inglizcha yozing: ${wd.uz}`, wd.en, same.length ? same : undefined);
    }
    return c(id, `"${wd.en}" so'zining ma'nosi nima?`, shuffle([wd.uz, ...others.map((x) => x.uz)], rnd), wd.uz);
  });
}

export function buildReview(lessons: Lesson[]): Lesson {
  const words = collectWords(lessons);
  return {
    id: "r1",
    kind: "review",
    title: "Takrorlash testi: 1–10-darslar",
    goal: `1–10-darslarning grammatikasi (${grammarTest.length} savol) va barcha ${words.length} ta so'z bo'yicha test. Ikkala qismdan kamida 70% olsangiz, 11-dars ochiladi.`,
    grammar: {
      topic: "1–10-darslar grammatikasi: qisqa takror",
      explain: summary,
      examples: [
        { en: "an apple, a book", uz: "bitta olma, bitta kitob" },
        { en: "My name is Aziz. What is your name?", uz: "Mening ismim Aziz. Sizning ismingiz nima?" },
        { en: "She is a doctor. Is she a doctor?", uz: "U shifokor. U shifokormi?" },
        { en: "I like tea. I don't like coffee.", uz: "Men choyni yoqtiraman. Qahvani yoqtirmayman." },
        { en: "Where are you from?", uz: "Qayerdansiz?" },
      ],
    },
    words: [],
    exercises: grammarTest,
    homework: { memorize: words, exercises: vocabularyTest(words) },
  };
}
