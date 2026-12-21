import type { DictationExercise, Exercise, ListenExercise, Skills } from "./types";
import { w } from "./build";

/**
 * Eshitish va yozish mashqlari (20-darsdan boshlab, har darsda).
 *
 * Qiyinlik asta-sekin oshadi:
 * - 20: bitta so'z eshitish; so'zga bitta harf yoki bitta so'z qo'yish
 * - 21: qisqa gap eshitish; gapdagi bitta so'zni yozish, birinchi qisqa gap
 * - 22: gapni eshitib yozish (3 so'z); gapni o'zgartirish
 * - 23: ikki gapli matn; fe'lni o'tgan zamonga o'tkazish
 * - 24: kichik hikoya; uzunroq gaplar
 * - 25: suhbat; savol va inkor tuzish
 * - 26: 5 gapli matn, 6–9 so'zli diktant; 4 gapli kichik matn yozish
 *
 * Tartib muhim: mashqlar osondan qiyinga turadi, shuning uchun ular aralashtirilmaydi (faqat variantlari).
 * Faqat shu darsgacha o'tilgan so'z va qoidalar ishlatiladi.
 */

/** Eshitib, variant tanlash. `question` bo'lmasa — ma'nosi so'raladi. `uz` javobdan keyin tarjima sifatida chiqadi. */
const hear = (id: string, audio: string, uz: string, options: string[], answer: string, question?: string): ListenExercise => ({
  type: "listen", id, audio, uz, options, answer, ...(question ? { question } : {}),
});
/** Eshitib, gapning hammasini yozish. */
const dictate = (id: string, audio: string, uz: string, accept?: string[]): DictationExercise => ({
  type: "dictation", id, audio, uz, answer: audio, ...(accept ? { accept } : {}),
});
/** Eshitib, faqat bo'sh joydagi so'zni yozish. */
const gap = (id: string, text: string, answer: string, uz: string): DictationExercise => ({
  type: "dictation", id, gap: text, audio: text.replace("___", answer), uz, answer,
});

const WHICH = "Qaysi gapni eshitdingiz?";

const MARKET = "Yesterday I went to the market. I bought some apples and bread. I met my friend there.";
const MARKET_UZ = "Kecha men bozorga bordim. Bir nechta olma va non sotib oldim. U yerda do'stimni uchratdim.";
const HOLIDAY = "Where did you go on holiday? We went to the sea. We stayed in a small hotel. The water was cold and I didn't swim.";
const HOLIDAY_UZ = "Ta'tilda qayerga bordingiz? — Dengizga bordik. Kichkina mehmonxonada qoldik. Suv sovuq edi va men suzmadim.";
const PLANS = "My name is Ali. Next year I am going to go to university. I am going to learn English and work abroad. Tonight I am going to study. I have an exam tomorrow.";
const PLANS_UZ = "Mening ismim Ali. Kelasi yil universitetga bormoqchiman. Ingliz tilini o'rganib, chet elda ishlamoqchiman. Bugun kechqurun dars qilmoqchiman. Ertaga imtihonim bor.";

export const SKILLS: Record<string, Skills> = {
  l20: {
    listening: [
      hear("l20s1", "summer", "yoz", ["qish", "bahor", "yoz"], "yoz"),
      hear("l20s2", "June", "iyun", ["January", "June", "July"], "June", "Qaysi oyni eshitdingiz?"),
      hear("l20s3", "on Monday", "dushanba kuni", ["dushanba kuni", "seshanba kuni", "yakshanba kuni"], "dushanba kuni"),
      hear("l20s4", "I get up at 7 o'clock", "Men soat yettida turaman.", ["Soat 6 da", "Soat 7 da", "Soat 8 da"], "Soat 7 da", "U soat nechada turadi?"),
    ],
    writing: [
      w("l20w1", "Tushib qolgan harfni topib, so'zni to'liq yozing: s_mmer (yoz)", "summer"),
      w("l20w2", "Tushib qolgan harfni topib, so'zni to'liq yozing: w_nter (qish)", "winter"),
      w("l20w3", "Bo'sh joyga bitta so'z yozing: I sleep ___ night. (Men kechasi uxlayman.)", "at"),
      w("l20w4", "Inglizcha yozing: \"may oyida\"", "in May"),
    ],
  },
  l21: {
    listening: [
      hear("l21s1", "How much is it?", "Bu qancha turadi?", ["Bu qancha turadi?", "Bu nima?", "Bu qayerda?"], "Bu qancha turadi?"),
      hear("l21s2", "I don't have any milk", "Menda umuman sut yo'q.", ["I have some milk", "I don't have any milk", "Do you have any milk?"], "I don't have any milk", WHICH),
      gap("l21s3", "I want some ___", "cheese", "Men biroz pishloq xohlayman."),
      gap("l21s4", "This bag is ___", "cheap", "Bu sumka arzon."),
    ],
    writing: [
      w("l21w1", "Tushib qolgan harfni topib, so'zni to'liq yozing: pr_ce (narx)", "price"),
      w("l21w2", "Bo'sh joyga bitta so'z yozing: I have ___ apples. (Menda bir nechta olma bor.)", "some"),
      w("l21w3", "Bo'sh joyga bitta so'z yozing: How ___ books do you have? (Sizda nechta kitob bor?)", "many"),
      w("l21w4", "Inglizcha yozing: \"Men biroz suv xohlayman.\"", "I want some water"),
    ],
  },
  l22: {
    listening: [
      hear("l22s1", "It was cold last night", "Kecha kechqurun sovuq edi.", ["Kecha kechqurun sovuq edi", "Kecha kechqurun issiq edi", "Bugun ertalab sovuq edi"], "Kecha kechqurun sovuq edi"),
      hear("l22s2", "They were late", "Ular kech qolishdi.", ["They are late", "They were late", "They weren't late"], "They were late", WHICH),
      gap("l22s3", "The weather was ___ yesterday", "warm", "Kecha ob-havo iliq edi."),
      hear("l22s4", "We were at the park yesterday. It was sunny.", "Biz kecha bog'da edik. Havo quyoshli edi.", ["Bog'da", "Maktabda", "Uyda"], "Bog'da", "Ular kecha qayerda edi?"),
      dictate("l22s5", "I was tired", "Men charchagan edim."),
    ],
    writing: [
      w("l22w1", "Bo'sh joyga bitta so'z yozing: She ___ at home yesterday. (U kecha uyda edi.)", "was"),
      w("l22w2", "Bo'sh joyga bitta so'z yozing: They ___ sad. (Ular xafa edi.)", "were"),
      w("l22w3", "O'tgan zamonga o'tkazib yozing: It is cold.", "It was cold"),
      w("l22w4", "Inkor qilib yozing: I was angry.", "I wasn't angry"),
      w("l22w5", "Inglizcha yozing: \"Biz maktabda edik.\"", "We were at school", ["We were in school", "We were at the school"]),
    ],
  },
  l23: {
    listening: [
      hear("l23s1", "She arrived two days ago", "U ikki kun oldin yetib keldi.", ["U ikki kun oldin yetib keldi", "U ikki hafta oldin yetib keldi", "U bugun yetib keldi"], "U ikki kun oldin yetib keldi"),
      hear("l23s2", "I worked on Sunday", "Men yakshanba kuni ishladim.", ["I work on Sunday", "I worked on Sunday", "I am working on Sunday"], "I worked on Sunday", WHICH),
      gap("l23s3", "We ___ football last week", "played", "Biz o'tgan hafta futbol o'ynadik."),
      hear("l23s4", "I finished work at 6 o'clock. I cooked dinner and watched TV.", "Men ishni soat oltida tugatdim. Kechki ovqat pishirdim va televizor ko'rdim.", ["Ishni tugatdi", "Kechki ovqat pishirdi", "Televizor ko'rdi"], "Ishni tugatdi", "U avval nima qildi? (and — va)"),
      dictate("l23s5", "She opened the window", "U derazani ochdi."),
    ],
    writing: [
      w("l23w1", "Qavsdagi fe'lni o'tgan zamonda yozing: I ___ English yesterday. (study)", "studied"),
      w("l23w2", "Qavsdagi fe'lni o'tgan zamonda yozing: The bus ___ here. (stop)", "stopped"),
      w("l23w3", "O'tgan zamonga o'tkazib yozing: They play football.", "They played football"),
      w("l23w4", "Inglizcha yozing: \"Biz soat sakkizda yetib keldik.\"", "We arrived at 8 o'clock", ["We arrived at eight o'clock", "We arrived at 8", "We arrived at eight"]),
      w("l23w5", "Inglizcha yozing: \"U (ayol) kecha kechki ovqat pishirdi.\"", "She cooked dinner yesterday", ["Yesterday she cooked dinner", "She made dinner yesterday", "Yesterday she made dinner"]),
    ],
  },
  l24: {
    listening: [
      hear("l24s1", MARKET, MARKET_UZ, ["Olma va non", "Olma va sut", "Non va pishloq"], "Olma va non", "U bozordan nima sotib oldi?"),
      hear("l24s2", MARKET, MARKET_UZ, ["Do'stini", "Opasini", "Ustozini"], "Do'stini", "U bozorda kimni uchratdi?"),
      gap("l24s3", "She ___ me a gift", "gave", "U menga sovg'a berdi."),
      gap("l24s4", "We ___ a big dog in the park", "saw", "Biz bog'da katta it ko'rdik."),
      dictate("l24s5", "He lost his phone", "U telefonini yo'qotdi."),
      dictate("l24s6", "I drank tea in the morning", "Men ertalab choy ichdim."),
    ],
    writing: [
      w("l24w1", "Qavsdagi fe'lni o'tgan zamonda yozing: They ___ soup last night. (eat)", "ate"),
      w("l24w2", "Qavsdagi fe'lni o'tgan zamonda yozing: I ___ a letter to my mother. (write)", "wrote"),
      w("l24w3", "O'tgan zamonga o'tkazib yozing: She goes to school.", "She went to school"),
      w("l24w4", "Inglizcha yozing: \"Men yaxshi kitob sotib oldim.\"", "I bought a good book"),
      w("l24w5", "Inglizcha yozing: \"U (erkak) kecha biz bilan keldi.\"", "He came with us yesterday", ["Yesterday he came with us"]),
      w("l24w6", "Inglizcha yozing: \"Biz parkda do'stlarimizni ko'rdik.\"", "We saw our friends in the park", ["We saw our friends at the park", "In the park we saw our friends"]),
    ],
  },
  l25: {
    listening: [
      hear("l25s1", HOLIDAY, HOLIDAY_UZ, ["Dengizga", "Tog'ga", "Ko'lga"], "Dengizga", "Ular ta'tilda qayerga borishdi?"),
      hear("l25s2", HOLIDAY, HOLIDAY_UZ, ["Suv sovuq edi", "U charchagan edi", "Yomg'ir yog'di"], "Suv sovuq edi", "Nega u suzmadi?"),
      hear("l25s3", "Did you see him?", "Uni (erkakni) ko'rdingizmi?", ["Did you see him?", "Did you see them?", "Do you see him?"], "Did you see him?", WHICH),
      gap("l25s4", "I ___ buy a ticket", "didn't", "Men chipta sotib olmadim."),
      dictate("l25s5", "Did you sleep well", "Yaxshi uxladingizmi?"),
      dictate("l25s6", "We didn't go to the village", "Biz qishloqqa bormadik."),
    ],
    writing: [
      w("l25w1", "Savolga aylantirib yozing: You saw the lake.", "Did you see the lake"),
      w("l25w2", "Inkor qilib yozing: He went to the airport.", "He didn't go to the airport"),
      w("l25w3", "Shu javobga savol yozing (Where ...?): \"We went to the beach.\"", "Where did you go"),
      w("l25w4", "Inglizcha yozing: \"Kecha nima yedingiz?\"", "What did you eat yesterday", ["Yesterday what did you eat"]),
      w("l25w5", "Inglizcha yozing: \"Men poyezdni ko'rmadim.\"", "I didn't see the train", ["I didn't see a train"]),
      w("l25w6", "Inglizcha yozing: \"U (ayol) o'tgan oy bizning uyimizga kelmadi.\"", "She didn't come to our house last month", ["Last month she didn't come to our house", "She didn't come to our home last month", "Last month she didn't come to our home"]),
    ],
  },
  l26: {
    listening: [
      hear("l26s1", PLANS, PLANS_UZ, ["Universitetga bormoqchi", "Uylanmoqchi", "Biznes boshlamoqchi"], "Universitetga bormoqchi", "Ali kelasi yil nima qilmoqchi?"),
      hear("l26s2", PLANS, PLANS_UZ, ["Chet elda", "Maktabda", "Bankda"], "Chet elda", "Ali qayerda ishlamoqchi?"),
      hear("l26s3", PLANS, PLANS_UZ, ["Ertaga imtihoni bor", "Ertaga ta'til", "Ertaga safarga ketadi"], "Ertaga imtihoni bor", "Nega Ali bugun kechqurun dars qiladi?"),
      dictate("l26s4", "She is going to become a doctor", "U shifokor bo'lmoqchi."),
      dictate("l26s5", "We are not going to buy a car", "Biz mashina sotib olmoqchi emasmiz."),
      dictate("l26s6", "What are you going to do next week", "Keyingi hafta nima qilmoqchisiz?"),
    ],
    writing: [
      w("l26w1", "Savolga aylantirib yozing: He is going to travel.", "Is he going to travel"),
      w("l26w2", "Shu javobga savol yozing (What ...?): \"I am going to cook dinner tonight.\"", "What are you going to do tonight", ["What are you going to do", "What are you going to cook tonight", "What are you going to cook"]),
      w("l26w3", "Kichik matn yozamiz, 1-gap: \"Men o'tgan yil kichkina shaharda yashadim.\"", "I lived in a small city last year", ["Last year I lived in a small city", "I lived in a small town last year", "Last year I lived in a small town"]),
      w("l26w4", "2-gap: \"Kecha men chipta sotib oldim.\"", "I bought a ticket yesterday", ["Yesterday I bought a ticket", "I bought the ticket yesterday", "Yesterday I bought the ticket"]),
      w("l26w5", "3-gap (going to bilan): \"Men keyingi hafta chet elga bormoqchiman.\"", "I am going to go abroad next week", ["Next week I am going to go abroad", "I am going abroad next week", "Next week I am going abroad", "I am going to travel abroad next week", "Next week I am going to travel abroad"]),
      w("l26w6", "4-gap (going to bilan): \"Men u yerda ish topmoqchiman.\"", "I am going to find a job there", ["There I am going to find a job"]),
    ],
  },
};

/** Darsning barcha baholanadigan mashqlari: oddiy mashqlar, keyin eshitish, keyin yozish. */
export function gradedExercises(lesson: { exercises: Exercise[]; skills?: Skills }): Exercise[] {
  return [...lesson.exercises, ...(lesson.skills?.listening ?? []), ...(lesson.skills?.writing ?? [])];
}
