import type { LessonSummary } from "../../api";

// Darslar yo'lidagi bitta dars: chapda dumaloq belgi, o'ngda kartochka.
export type LessonState = "done" | "open" | "locked";

interface Props {
  lesson: LessonSummary;
  number: number; // butun kursdagi tartib raqami
  state: LessonState;
  isCurrent: boolean;
}

// Har holat uchun klasslar bitta obyektda — JSX ichida uzun if/else yozmaslik uchun.
const nodeStyle: Record<LessonState, string> = {
  done: "bg-accent text-white",
  open: "bg-brand text-white dark:text-[#0b1120]",
  locked: "bg-line text-muted",
};

export function LessonNode({ lesson: l, number, state, isCurrent }: Props) {
  const isReview = l.kind === "review";
  const subtitle = state === "locked" ? "Oldingi dars va uyga vazifani tugating"
    : l.bestScore !== null ? `${isReview ? "1-qism" : "Dars"} natijasi: ${l.bestScore}/${l.total}` : l.goal;

  const card = (
    <>
      <span className="m-0 block leading-snug font-bold text-ink">{l.title}</span>
      <span className="mt-0.5 block text-sm leading-snug text-muted">{subtitle}</span>
    </>
  );

  return (
    // relative + z-10: belgi chiziq (CoursePath'dagi vertikal chiziq) ustida turishi uchun
    <li className="relative z-10 flex items-start gap-4">
      <span aria-hidden="true" className={`flex size-12 shrink-0 items-center justify-center rounded-full text-lg font-extrabold shadow-sm ring-4 ring-bg ${nodeStyle[state]} ${isCurrent ? "outline-4 outline-brand-soft" : ""}`}>
        {state === "done" ? "✓" : state === "locked" ? <LockIcon /> : isReview ? "✎" : number}
      </span>

      <div className="min-w-0 flex-1">
        {state === "locked" ? (
          // Yopiq dars — havola emas, oddiy blok. aria-disabled ekran o'quvchiga "faol emas" deydi.
          <div aria-disabled="true" className="rounded-2xl border border-line bg-surface/60 p-4 opacity-70">{card}</div>
        ) : (
          <a href={`#/lesson/${l.id}`}
            className={`block rounded-2xl border bg-surface p-4 no-underline shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-3 focus-visible:outline-brand ${isCurrent ? "border-brand border-2" : "border-line"}`}>
            {isCurrent && <span className="mb-1 inline-block rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-strong">{isReview ? "Hozirgi test" : "Hozirgi dars"}</span>}
            {card}
          </a>
        )}

        {/* Dars tugagan bo'lsa (yoki mashqlari o'tkazib yuborilib, vazifasi bajarilgan bo'lsa) — uyga vazifa belgisi (bajarilgan: yashil, kutilmoqda: sariq) */}
        {(l.completed || l.homeworkDone) && (
          <a href={`#/homework/${l.id}`}
            className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-semibold no-underline ${l.homeworkDone ? "bg-ok-soft text-ok" : "bg-accent/15 text-amber-700 dark:text-amber-300"}`}>
            {isReview
              ? (l.homeworkDone ? `So'zlar testi: ${l.homeworkBest}/${l.homeworkTotal}` : "2-qism: so'zlar testi →")
              : (l.homeworkDone ? `Uyga vazifa: ${l.homeworkBest}/${l.homeworkTotal}` : "Uyga vazifa kutilmoqda →")}
          </a>
        )}
      </div>
    </li>
  );
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z" />
    </svg>
  );
}
