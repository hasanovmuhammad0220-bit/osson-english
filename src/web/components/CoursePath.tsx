import type { UnitSummary } from "../api";
import { CourseHero } from "./course/CourseHero";
import { LessonNode, type LessonState } from "./course/LessonNode";
import { UnitCard } from "./course/UnitCard";
import { BackButton } from "./ui/BackButton";

// Ikki xil ko'rinish:
//  1) unitId berilmagan  → bosh sahifa: CourseHero + bo'lim kartochkalari (darslar yashirin)
//  2) unitId berilgan    → bo'lim sahifasi: shu bo'limning darslar yo'li
export function CoursePath({ units, userName, unitId }: { units: UnitSummary[]; userName: string; unitId?: string }) {
  const all = units.flatMap((u) => u.lessons);
  const isFinished = (l: (typeof all)[number]) => l.completed && l.homeworkDone;
  const done = all.filter(isFinished).length;
  const current = all.find((l) => l.unlocked && !isFinished(l));
  // Hozirgi dars qaysi bo'limda ekanini topamiz — o'sha bo'lim kartochkasi ajratib ko'rsatiladi.
  const currentUnitId = units.find((u) => u.lessons.some((l) => l.id === current?.id))?.id;

  // ---- 2) Bo'lim sahifasi ----
  if (unitId) {
    const ui = units.findIndex((u) => u.id === unitId);
    const unit = units[ui];
    if (!unit) {
      return (
        <section className="card">
          <p>Bunday bo'lim topilmadi.</p>
          <BackButton href="#/">&larr; Bosh sahifa</BackButton>
        </section>
      );
    }
    return (
      <section>
        <BackButton href="#/" className="mb-4">&larr; Bo'limlar</BackButton>
        <header className="mb-5 flex items-center gap-3">
          <span className="rounded-lg bg-brand-soft px-2.5 py-1 text-sm font-extrabold text-brand-strong">{ui + 1}</span>
          <div>
            <h1 className="m-0 text-xl font-extrabold text-ink">{unit.title}</h1>
            <p className="m-0 text-sm text-muted">{unit.description}</p>
          </div>
        </header>

        {/* before: — darslarni bog'laydigan vertikal chiziq. left-6 = belgi kengligining yarmi (48px / 2). */}
        <ol className="relative m-0 flex list-none flex-col gap-4 p-0 before:absolute before:top-6 before:bottom-6 before:left-6 before:w-0.5 before:-translate-x-1/2 before:bg-line before:content-['']">
          {unit.lessons.map((l) => {
            const state: LessonState = isFinished(l) ? "done" : l.unlocked ? "open" : "locked";
            // Dars raqami: takrorlash testlari sanalmaydi (11-dars test qo'shilgandan keyin ham 11-dars bo'lib qoladi).
            const number = all.slice(0, all.indexOf(l) + 1).filter((x) => x.kind !== "review").length;
            return <LessonNode key={l.id} lesson={l} number={number} state={state} isCurrent={current?.id === l.id} />;
          })}
        </ol>
      </section>
    );
  }

  // ---- 1) Bosh sahifa ----
  return (
    <>
      <CourseHero userName={userName} done={done} total={all.length} current={current} />
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="m-0 text-lg font-extrabold text-ink">Bo'limlar</h2>
        <a href="#/game" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 font-bold text-white no-underline shadow-md transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand dark:text-[#0b1120]">
          <img src="/img/3d/bullseye.webp" alt="" width={28} height={28} /> O'yin
        </a>
      </div>
      <div className="flex flex-col gap-3">
        {units.map((unit, ui) => (
          <UnitCard key={unit.id} unit={unit} number={ui + 1} isCurrent={unit.id === currentUnitId} />
        ))}
      </div>
    </>
  );
}
