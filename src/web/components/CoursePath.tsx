import type { UnitSummary } from "../api";
import { CourseHero } from "./course/CourseHero";
import { LessonNode, type LessonState } from "./course/LessonNode";

// Bosh sahifa: yuqorida CourseHero, pastda bo'limlar va darslar yo'li.
// Bu komponent faqat "hisoblaydi" (qaysi dars tugagan, qaysi hozirgi),
// ko'rinishni esa kichik komponentlarga (CourseHero, LessonNode) topshiradi.
export function CoursePath({ units, userName }: { units: UnitSummary[]; userName: string }) {
  const all = units.flatMap((u) => u.lessons);
  const isFinished = (l: (typeof all)[number]) => l.completed && l.homeworkDone;
  const done = all.filter(isFinished).length;
  const current = all.find((l) => l.unlocked && !isFinished(l));

  return (
    <>
      <CourseHero userName={userName} done={done} total={all.length} current={current} />

      {units.map((unit, ui) => (
        <section key={unit.id} className="mb-8">
          <header className="mb-4 flex items-center gap-3">
            <span className="rounded-lg bg-brand-soft px-2.5 py-1 text-sm font-extrabold text-brand-strong">{ui + 1}</span>
            <div>
              <h2 className="m-0 text-lg font-extrabold text-ink">{unit.title}</h2>
              <p className="m-0 text-sm text-muted">{unit.description}</p>
            </div>
          </header>

          {/* relative + before: — ro'yxat orqasida vertikal chiziq chizamiz (belgilarni bog'laydi).
              left-6 = belgi kengligining yarmi (size-12 → 48px / 2 = 24px). */}
          <ol className="relative m-0 flex list-none flex-col gap-4 p-0 before:absolute before:top-6 before:bottom-6 before:left-6 before:w-0.5 before:-translate-x-1/2 before:bg-line before:content-['']">
            {unit.lessons.map((l) => {
              const state: LessonState = isFinished(l) ? "done" : l.unlocked ? "open" : "locked";
              return <LessonNode key={l.id} lesson={l} number={all.indexOf(l) + 1} state={state} isCurrent={current?.id === l.id} />;
            })}
          </ol>
        </section>
      ))}
    </>
  );
}
