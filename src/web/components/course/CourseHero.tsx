import type { LessonSummary } from "../../api";
import { HeroScene } from "./HeroScene";

// Bosh sahifaning yuqori qismi: salomlashish, umumiy progress va "davom etish" tugmasi.
// Faqat ko'rsatish bilan shug'ullanadi — qaysi dars "hozirgi" ekanini CoursePath hisoblab beradi.
interface Props {
  userName: string;
  done: number; // tugatilgan darslar soni
  total: number; // jami darslar
  current: LessonSummary | undefined; // navbatdagi dars (bo'lmasa — hammasi tugagan)
}

export function CourseHero({ userName, done, total, current }: Props) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  // Navbatdagi dars tugagan bo'lsa — uning uyga vazifasiga, aks holda darsning o'ziga yuboramiz.
  const href = current ? (current.completed ? `#/homework/${current.id}` : `#/lesson/${current.id}`) : null;
  const label = !current ? null : done === 0 && !current.completed ? "Birinchi darsni boshlash"
    : current.completed ? "Uyga vazifani bajarish" : "Davom etish";

  return (
    // bg-gradient-to-br: chap-yuqoridan o'ng-pastga rang o'tishi (brand → brand-strong)
    <section className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-brand-strong p-6 dark:from-[#1e3a8a] dark:to-[#172554] text-white shadow-lg sm:p-8">
      {/* Orqa fondagi animatsiya (bezak). Matn va tugmalar quyidagi z-10 qatlamda — har doim ustida. */}
      <HeroScene />
      {/* sm:max-w-[58%] — kompyuterda matn chap tomonda qoladi, o'ng 42% animatsiyaga bo'sh */}
      <div className="relative z-10 sm:max-w-[58%]">
        <h1 className="m-0 text-2xl font-extrabold sm:text-3xl">
          {userName ? `Salom, ${userName}!` : "Ingliz tilini noldan boshlang"}
        </h1>
        {/* text-white/85 — oq rang 85% shaffoflik bilan: asosiy matndan sal yumshoqroq */}
        <p className="mt-2 mb-5 text-white/85">
          Har darsda grammatika, yangi so'zlar, mashqlar va uyga vazifa.
        </p>

        {/* Progress: role="progressbar" ekran o'quvchi dasturlar uchun (accessibility) */}
        <div className="mb-1 flex items-baseline justify-between text-sm font-semibold">
          <span>{done} / {total} dars</span>
          <span>{pct}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white/25" role="progressbar"
          aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Kurs progressi">
          <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {href && (
            // hover: va focus-visible: — sichqoncha ustiga kelganda va klaviatura bilan tanlanganda ko'rinish
            <a href={href} className="inline-flex items-center rounded-xl bg-white px-5 py-3 font-bold text-[#1e40af] no-underline shadow-md transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white">
              {label} &rarr;
            </a>
          )}
          <a href="#/alphabet" className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-3 font-semibold text-white no-underline transition hover:bg-white/25 focus-visible:outline-3 focus-visible:outline-white">
            <span aria-hidden="true" className="flex gap-0.5">
              <span className="rounded bg-[#d63a30] px-1.5 text-xs leading-5">A</span>
              <span className="rounded bg-[#2b8a3e] px-1.5 text-xs leading-5">B</span>
              <span className="rounded bg-[#1971c2] px-1.5 text-xs leading-5">C</span>
            </span>
            Alifbo
          </a>
        </div>
      </div>
    </section>
  );
}
