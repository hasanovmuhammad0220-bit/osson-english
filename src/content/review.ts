import type { Exercise, Lesson, Word } from "./types";
import { c, l, o, w } from "./build";

/**
 * Takrorlash testlari:
 * - kichik testlar m1–m8: har 3 darsdan keyin, faqat o'sha 3 dars (1–3, 4–6, 7–9, 11–13, 14–16, 17–19, 21–23, 24–26);
 * - katta testlar: r1 (10-darsdan keyin, 1–10), r2 (20-darsdan keyin, 11–20), r3 (26-darsdan keyin, 1–26).
 * 1-qism: grammatika testi (dars mashqlari kabi, bittadan, javob darhol ko'rinadi).
 * 2-qism: so'zlar testi — shu darslardagi BARCHA so'zlar (uyga vazifa mexanizmi orqali, javoblarni server tekshiradi).
 * Ikkala qismdan kamida 70% olinsa, keyingi dars ochiladi.
 */

const r1Grammar: Exercise[] = [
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

const r1Summary = [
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

/** Boshqa testdagi savolni yangi id bilan qayta ishlatish (id'lar butun kursda yagona bo'lishi shart). */
const reId = (list: Exercise[], prefix: string): Exercise[] => list.map((ex, i) => ({ ...ex, id: `${prefix}${i + 1}` }));

/** Berilgan darslardagi barcha so'zlar (takrorlanmasdan). */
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
export function vocabularyTest(words: Word[], prefix = "r1h", seed = 2026): Exercise[] {
  const rnd = seeded(seed);
  const order = shuffle(words, rnd);
  return order.map((wd, i) => {
    const id = `${prefix}${i + 1}`;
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

/** Bitta takrorlash testining tavsifi. */
export interface ReviewSpec {
  id: string;
  /** Qaysi darsdan keyin turadi. */
  after: string;
  /** Qamraladigan darslar oralig'i (kursdagi tartib raqami, 1 dan; testlar sanalmaydi). */
  from: number;
  to: number;
  /** Bo'lmasa (kichik testlarda) — shu darslarning o'z mashqlari olinadi. */
  grammar?: Exercise[];
  /** Bo'lmasa — har dars uchun bitta qisqa qoida (LESSON_SUMMARY). */
  summary?: string[];
  /** Bo'lmasa — har darsning grammatika misollaridan ikkitadan. */
  examples?: { en: string; uz: string }[];
  seed: number;
}

export function buildReview(spec: ReviewSpec, lessons: Lesson[]): Lesson {
  const words = collectWords(lessons);
  const range = `${spec.from}–${spec.to}`;
  // Kichik testda grammatika qismi = shu darslarning mashqlari (id'lari yangi, chunki id kursda yagona bo'lishi shart).
  const grammar = spec.grammar ?? reId(lessons.flatMap((x) => x.exercises), `${spec.id}e`);
  const summary = spec.summary ?? LESSON_SUMMARY.slice(spec.from - 1, spec.to);
  const examples = spec.examples ?? lessons.flatMap((x) => x.grammar.examples.slice(0, 2).map(({ en, uz }) => ({ en, uz })));
  return {
    id: spec.id,
    kind: "review",
    title: `Takrorlash testi: ${range}-darslar`,
    goal: `${range}-darslarning grammatikasi (${grammar.length} savol) va barcha ${words.length} ta so'z bo'yicha test. Ikkala qismdan kamida 70% olsangiz, keyingi dars ochiladi.`,
    grammar: {
      topic: `${range}-darslar grammatikasi: qisqa takror`,
      explain: summary,
      examples,
    },
    words: [],
    exercises: grammar,
    homework: { memorize: words, exercises: vocabularyTest(words, `${spec.id}h`, spec.seed) },
  };
}

// ---------------- 11–16-darslar (r3 ichida ishlatiladi) ----------------

const r2Grammar: Exercise[] = [
  c("r2e1", "Bo'sh joy: ___ are my keys. (yaqinda, ko'p)", ["This", "These", "That", "Those"], "These"),
  c("r2e2", "Bo'sh joy: ___ is a big car. (uzoqda, bitta)", ["This", "These", "That", "Those"], "That"),
  c("r2e3", "To'g'risini tanlang:", ["These is pens", "These are pens", "This are pens"], "These are pens"),
  o("r2e4", "Tuzing: \"Bu mening telefonim.\"", ["phone", "is", "This", "my"], "This is my phone"),
  c("r2e5", "Bo'sh joy: There ___ two cats in the room.", ["is", "are"], "are"),
  c("r2e6", "Bo'sh joy: There ___ a book on the table.", ["is", "are"], "is"),
  o("r2e7", "Tuzing: \"Xonada mushuk bor.\"", ["a cat", "There", "in the room", "is"], "There is a cat in the room"),
  c("r2e8", "\"under the table\" nima degani?", ["stol ustida", "stol tagida", "stol ichida"], "stol tagida"),
  o("r2e9", "Savol tuzing: \"Bu yerda bank bormi?\"", ["a bank", "there", "Is", "here"], "Is there a bank here"),
  c("r2e10", "To'g'risini tanlang:", ["She cans swim", "She can swim", "She can swims"], "She can swim"),
  c("r2e11", "Inkorni tanlang: \"U (erkak) mashina hayday olmaydi.\"", ["He can't drive", "He don't can drive", "He can't drives"], "He can't drive"),
  c("r2e12", "\"Can you cook?\" savoliga javob:", ["Yes, I can", "Yes, I do", "Yes, I cook"], "Yes, I can"),
  o("r2e13", "Savol tuzing: \"Menga yordam bera olasizmi?\"", ["help", "you", "Can", "me"], "Can you help me"),
  c("r2e14", "To'g'risini tanlang: \"Men har kuni ishlayman.\"", ["I am work every day", "I work every day", "I works every day"], "I work every day"),
  c("r2e15", "Bo'sh joy: They usually ___ tea.", ["drink", "drinks", "are drink"], "drink"),
  o("r2e16", "Tuzing: \"Biz har kuni maktabga boramiz.\"", ["to school", "go", "We", "every day"], "We go to school every day"),
  c("r2e17", "Bo'sh joy: She ___ in a bank.", ["work", "works", "working"], "works"),
  c("r2e18", "\"go\" he / she bilan:", ["gos", "goes", "goies"], "goes"),
  c("r2e19", "\"study\" he / she bilan:", ["studys", "studies", "studyes"], "studies"),
  c("r2e20", "Bo'sh joy: She ___ a cat.", ["have", "has", "haves"], "has"),
  c("r2e21", "Savolni tanlang: \"Choyni yoqtirasizmi?\"", ["Do you like tea?", "Does you like tea?", "You like tea?"], "Do you like tea?"),
  c("r2e22", "To'g'risini tanlang:", ["Does she works?", "Does she work?", "Do she work?"], "Does she work?"),
  c("r2e23", "Inkorni tanlang: \"U (erkak) go'sht yemaydi.\"", ["He don't eat meat", "He doesn't eat meat", "He doesn't eats meat"], "He doesn't eat meat"),
  o("r2e24", "Savol tuzing: \"U (ayol) qayerda yashaydi?\"", ["live", "does", "Where", "she"], "Where does she live"),
  l("r2e25", "I don't understand", ["Men tushunmayman", "Men tushunaman", "U tushunmaydi"], "Men tushunmayman"),
];

const r2Summary = [
  "11-dars: this (bu, yaqinda) / that (u, uzoqda); ko'plikda these / those: \"These are pens.\"",
  "12-dars: There is (bitta) / There are (ko'p) ... bor: \"There is a cat in the room.\" Joy: in, on, under.",
  "13-dars: can / can't + oddiy fe'l, hamma shaxsda bir xil: \"She can swim.\" \"Can you help me?\"",
  "14-dars: Present Simple — har kungi ish: I / you / we / they + fe'l: \"I work every day.\" (am / are yo'q!)",
  "15-dars: he / she / it + fe'l-s: works, goes, watches, studies; have → has.",
  "16-dars: savol Do / Does, inkor don't / doesn't; does'dan keyin -s tushadi: \"Does she work?\"",
];

// ---------------- 17–26-darslar ----------------

const r3Grammar: Exercise[] = [
  c("r3e1", "Bo'sh joy: She ___ cooking now.", ["am", "is", "are"], "is"),
  c("r3e2", "\"run\" + -ing = ?", ["runing", "running", "runeing"], "running"),
  o("r3e3", "Tuzing: \"Men hozir kitob o'qiyapman.\"", ["a book", "reading", "I am", "now"], "I am reading a book now"),
  c("r3e4", "Savolni tanlang: \"Nima qilyapsiz?\"", ["What do you doing?", "What are you doing?", "What you are doing?"], "What are you doing?"),
  c("r3e5", "Bo'sh joy: I ___ tea every morning.", ["drink", "am drinking"], "drink"),
  c("r3e6", "Inkorni tanlang: \"Ular o'ynashmayapti.\"", ["They aren't playing", "They don't playing", "They not playing"], "They aren't playing"),
  c("r3e7", "Bo'sh joy: I know ___ . (she)", ["she", "her", "hers"], "her"),
  c("r3e8", "Bo'sh joy: Come with ___ ! (we)", ["we", "our", "us"], "us"),
  o("r3e9", "Tuzing: \"Men ularni sevaman.\"", ["them", "love", "I"], "I love them"),
  c("r3e10", "Bo'sh joy: ___ 7 o'clock", ["in", "on", "at"], "at"),
  c("r3e11", "Bo'sh joy: ___ Sunday", ["in", "on", "at"], "on"),
  c("r3e12", "Bo'sh joy: ___ winter", ["in", "on", "at"], "in"),
  l("r3e13", "My birthday is in October", ["Tug'ilgan kunim oktabrda", "Tug'ilgan kunim avgustda", "Tug'ilgan kunim dekabrda"], "Tug'ilgan kunim oktabrda"),
  c("r3e14", "Bo'sh joy: Do you have ___ bread?", ["some", "any"], "any"),
  c("r3e15", "Bo'sh joy: ___ apples do you want?", ["How much", "How many"], "How many"),
  o("r3e16", "Savol tuzing: \"Bu sumka qancha turadi?\"", ["this bag", "is", "How much"], "How much is this bag"),
  c("r3e17", "Bo'sh joy: I ___ tired yesterday.", ["was", "were"], "was"),
  c("r3e18", "Bo'sh joy: We ___ at home.", ["was", "were"], "were"),
  o("r3e19", "Savol tuzing: \"Kecha uyda edingizmi?\"", ["at home", "you", "Were", "yesterday"], "Were you at home yesterday"),
  c("r3e20", "\"watch\" o'tgan zamonda:", ["watched", "watcht", "watchd"], "watched"),
  c("r3e21", "\"stop\" o'tgan zamonda:", ["stoped", "stopped", "stopt"], "stopped"),
  c("r3e22", "\"see\" o'tgan zamonda:", ["seed", "saw", "seen"], "saw"),
  c("r3e23", "\"drink\" o'tgan zamonda:", ["drinked", "drank", "drunk"], "drank"),
  o("r3e24", "Tuzing: \"U (ayol) olma yedi.\"", ["an apple", "ate", "She"], "She ate an apple"),
  c("r3e25", "Savolni tanlang: \"Ko'rdingizmi?\"", ["Did you see?", "Did you saw?", "Do you saw?"], "Did you see?"),
  c("r3e26", "Inkorni tanlang: \"Men qo'ng'iroq qilmadim.\"", ["I didn't call", "I didn't called", "I not called"], "I didn't call"),
  o("r3e27", "Savol tuzing: \"Nima yedingiz?\"", ["eat", "did", "What", "you"], "What did you eat"),
  c("r3e28", "Bo'sh joy: She is going ___ travel.", ["to", "for", "at"], "to"),
  o("r3e29", "Tuzing: \"Men ingliz tilini o'rganmoqchiman.\"", ["English", "going to", "I am", "learn"], "I am going to learn English"),
  l("r3e30", "Are you going to come tomorrow?", ["Ertaga kelasizmi?", "Kecha keldingizmi?", "Hozir kelyapsizmi?"], "Ertaga kelasizmi?"),
];

const r3Summary = [
  "17-dars: hozir bo'layotgan ish — am / is / are + fe'l-ing: \"I am reading now.\" (write → writing, run → running)",
  "18-dars: savol \"Are you ...ing?\", inkor \"isn't / aren't ...ing\". Odat — Present Simple, hozir — Continuous.",
  "19-dars: me, you, him, her, it, us, them — fe'l va predlogdan keyin: \"Call me.\" \"with us\".",
  "20-dars: at + soat (at 7 o'clock), on + kun (on Monday), in + oy / fasl / yil (in May, in winter).",
  "21-dars: some — tasdiqda, any — savol va inkorda. How many? — nechta, How much? — qancha / necha pul.",
  "22-dars: was (I, he, she, it), were (you, we, they): \"I was at home.\" Inkor: wasn't / weren't.",
  "23-dars: to'g'ri fe'llar + -ed: worked, lived, studied, stopped.",
  "24-dars: noto'g'ri fe'llar yodlanadi: went, ate, saw, had, did, made, bought ...",
  "25-dars: savol Did + oddiy fe'l (\"Did you go?\"), inkor didn't + oddiy fe'l (\"I didn't see him\").",
  "26-dars: kelajak reja — am / is / are + going to + fe'l: \"I am going to learn English.\"",
];

/** 1–26-darslarning har biri uchun bitta qisqa qoida (indeks = dars raqami - 1). */
const LESSON_SUMMARY = [...r1Summary, ...r2Summary, ...r3Summary];

/** Kichik test: `from`–`to` darslar (3 ta), oxirgisidan keyin turadi. */
const mini = (n: number, from: number, to: number): ReviewSpec => ({
  id: `m${n}`, after: `l${to}`, from, to, seed: 3000 + n,
});

/**
 * Tartib muhim: bitta darsdan keyin bir nechta test tursa, ular shu ro'yxatdagi tartibda chiqadi
 * (masalan 26-darsdan keyin avval m8, keyin r3).
 */
export const REVIEWS: ReviewSpec[] = [
  mini(1, 1, 3), mini(2, 4, 6), mini(3, 7, 9),
  {
    id: "r1", after: "l10", from: 1, to: 10, grammar: r1Grammar, summary: r1Summary, seed: 2026,
    examples: [
      { en: "an apple, a book", uz: "bitta olma, bitta kitob" },
      { en: "My name is Aziz. What is your name?", uz: "Mening ismim Aziz. Sizning ismingiz nima?" },
      { en: "She is a doctor. Is she a doctor?", uz: "U shifokor. U shifokormi?" },
      { en: "I like tea. I don't like coffee.", uz: "Men choyni yoqtiraman. Qahvani yoqtirmayman." },
      { en: "Where are you from?", uz: "Qayerdansiz?" },
    ],
  },
  mini(4, 11, 13), mini(5, 14, 16), mini(6, 17, 19),
  {
    // 20-darsdan keyin: 11–20-darslar (har 10 darsdan keyin katta test).
    id: "r2", after: "l20", from: 11, to: 20, seed: 1120,
    grammar: [...r2Grammar, ...reId(r3Grammar.slice(0, 12), "r2c")],
    examples: [
      { en: "These are my keys.", uz: "Bular mening kalitlarim." },
      { en: "There is a cat in the room.", uz: "Xonada mushuk bor." },
      { en: "She can swim. Does she work?", uz: "U suza oladi. U ishlaydimi?" },
      { en: "What are you doing? — I am reading.", uz: "Nima qilyapsiz? — O'qiyapman." },
      { en: "Call me at 7 o'clock.", uz: "Menga soat yettida qo'ng'iroq qiling." },
    ],
  },
  mini(7, 21, 23), mini(8, 24, 26),
  {
    // 26-darsdan keyin: 1–26-darslarning hammasi (egasining talabi). 1–16-darslardan tanlangan savollar + 17–26 to'liq.
    id: "r3", after: "l26", from: 1, to: 26, seed: 1726,
    grammar: [
      ...reId(r1Grammar.filter((_, i) => i % 2 === 0), "r3a"),
      ...reId(r2Grammar.filter((_, i) => i % 2 === 0), "r3b"),
      ...r3Grammar,
    ],
    summary: [...r1Summary, ...r2Summary, ...r3Summary],
    examples: [
      { en: "What are you doing? — I am watching TV.", uz: "Nima qilyapsiz? — Televizor ko'ryapman." },
      { en: "Call me at 7 o'clock.", uz: "Menga soat yettida qo'ng'iroq qiling." },
      { en: "I was tired yesterday.", uz: "Men kecha charchagan edim." },
      { en: "Did you go to the market? — Yes, I did.", uz: "Bozorga bordingizmi? — Ha." },
      { en: "I am going to learn English.", uz: "Men ingliz tilini o'rganmoqchiman." },
    ],
  },
];
