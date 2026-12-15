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
    : current.completed ? (current.kind === "review" ? "So'zlar testini topshirish" : "Uyga vazifani bajarish")
    : current.kind === "review" ? "Takrorlash testini boshlash" : "Davom etish";

  return (
    // Yorug' (light) kartochka: tepada jonli rasm-banner, pastda matn va tugmalar.
    // Matn rasm ustiga chiqmaydi — shuning uchun rasm kompozitsiyasi to'liq saqlanadi va matn doim o'qiladi.
    <section className="mb-6 overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_12px_30px_rgba(30,64,175,.12)]">
      <HeroScene />
      <div className="p-6 text-ink sm:p-8">
        <h1 className="m-0 text-2xl font-extrabold sm:text-3xl">
          {userName ? `Salom, ${userName}!` : "Ingliz tilini noldan boshlang"}
        </h1>
        <p className="mt-2 mb-5 text-muted">
          Har darsda grammatika, yangi so'zlar, mashqlar va uyga vazifa.
        </p>

        {/* Progress: role="progressbar" ekran o'quvchi dasturlar uchun (accessibility) */}
        <div className="mb-1 flex items-baseline justify-between text-sm font-semibold">
          <span>{done} / {total} dars</span>
          <span>{pct}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-line" role="progressbar"
          aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Kurs progressi">
          <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {href && (
            // hover: va focus-visible: — sichqoncha ustiga kelganda va klaviatura bilan tanlanganda ko'rinish
            <a href={href} className="inline-flex items-center rounded-xl bg-brand px-5 py-3 font-bold text-white no-underline shadow-md transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand dark:text-[#0b1120]">
              {label} &rarr;
            </a>
          )}
          <a href="#/alphabet" className="inline-flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-3 font-semibold text-brand-strong no-underline transition hover:brightness-95 focus-visible:outline-3 focus-visible:outline-brand">
            <span aria-hidden="true" className="flex gap-0.5">
              <span className="rounded bg-[#d63a30] px-1.5 text-white text-xs leading-5">A</span>
              <span className="rounded bg-[#2b8a3e] px-1.5 text-white text-xs leading-5">B</span>
              <span className="rounded bg-[#1971c2] px-1.5 text-white text-xs leading-5">C</span>
            </span>
            Alifbo
          </a>
        </div>
      </div>
    </section>
  );
}
