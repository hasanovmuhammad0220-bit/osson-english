import type { UnitSummary } from "../../api";

// Bosh sahifadagi bitta bo'lim kartochkasi. Ichidagi darslar bu yerda ko'rinmaydi —
// faqat bo'lim nomi va progress. Bosilganda #/unit/u1 sahifasi ochiladi (u yerda darslar yo'li).
interface Props {
  unit: UnitSummary;
  number: number; // bo'lim tartib raqami (1, 2, 3...)
  isCurrent: boolean; // foydalanuvchi hozir shu bo'limda o'qiyaptimi
}

export function UnitCard({ unit, number, isCurrent }: Props) {
  const total = unit.lessons.length;
  const done = unit.lessons.filter((l) => l.completed && l.homeworkDone).length;
  const locked = !unit.lessons.some((l) => l.unlocked); // bitta ham ochiq dars yo'q → bo'lim yopiq
  const finished = total > 0 && done === total;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const inner = (
    <div className="flex items-center gap-4">
      {/* Chapdagi katta raqam/belgi: tugagan → ✓, yopiq → qulf, aks holda bo'lim raqami */}
      <span aria-hidden="true" className={`flex size-14 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold
        ${finished ? "bg-accent text-white" : locked ? "bg-line text-muted" : "bg-brand text-white dark:text-[#0b1120]"}`}>
        {finished ? "✓" : locked ? <LockIcon /> : number}
      </span>

      <div className="min-w-0 flex-1">
        {isCurrent && <span className="mb-1 inline-block rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-strong">Hozir shu yerdasiz</span>}
        <h2 className="m-0 text-lg leading-snug font-extrabold text-ink">{unit.title}</h2>
        <p className="m-0 mt-0.5 text-sm text-muted">{locked ? "Oldingi bo'limni tugating" : unit.description}</p>

        {/* Bo'lim ichidagi progress: nechta dars tugagani */}
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-line" role="progressbar"
            aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${unit.title} progressi`}>
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-sm font-semibold whitespace-nowrap text-muted">{done} / {total} dars</span>
        </div>
      </div>

      {!locked && <span aria-hidden="true" className="text-2xl text-muted">›</span>}
    </div>
  );

  const box = "block rounded-2xl border bg-surface p-4 no-underline shadow-sm";
  return locked ? (
    <div aria-disabled="true" className={`${box} border-line opacity-70`}>{inner}</div>
  ) : (
    <a href={`#/unit/${unit.id}`}
      className={`${box} transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-3 focus-visible:outline-brand ${isCurrent ? "border-2 border-brand" : "border-line"}`}>
      {inner}
    </a>
  );
}

function LockIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z" />
    </svg>
  );
}
