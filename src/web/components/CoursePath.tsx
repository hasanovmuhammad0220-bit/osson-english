import type { UnitSummary } from "../api";

export function CoursePath({ units, userName }: { units: UnitSummary[]; userName: string }) {
  const all = units.flatMap((u) => u.lessons);
  const done = all.filter((l) => l.completed && l.homeworkDone).length;
  const current = all.find((l) => l.unlocked && !(l.completed && l.homeworkDone));
  const currentHref = current ? (current.completed ? `#/homework/${current.id}` : `#/lesson/${current.id}`) : null;

  return (
    <>
      <section className="hero">
        <h1>{userName ? `Salom, ${userName}!` : "Ingliz tilini noldan boshlang"}</h1>
        <p>Har darsda grammatika, yangi so'zlar, mashqlar va uyga vazifa. Tushunmagan joyingizni ustozdan so'rang.</p>
        <div className="progress" aria-label={`${done} / ${all.length} dars tugatildi`}>
          <div className="progress-fill" style={{ width: `${(done / all.length) * 100}%` }} />
        </div>
        <p className="muted small">{done} / {all.length} dars tugatildi</p>
        {current && currentHref && (
          <a className="btn btn-primary" href={currentHref}>
            {done === 0 && !current.completed ? "Birinchi darsni boshlash" : current.completed ? "Uyga vazifani bajarish" : "Davom etish"}
          </a>
        )}
        <a className="alphabet-link" href="#/alphabet">
          <span className="alphabet-chips" aria-hidden="true"><span className="c0">A</span><span className="c3">B</span><span className="c5">C</span></span>
          Alifbo: 26 ta harfni tinglash
        </a>
      </section>

      {units.map((unit) => (
        <section className="unit" key={unit.id}>
          <header className="unit-head">
            <h2>{unit.title}</h2>
            <p>{unit.description}</p>
          </header>
          <ol className="path">
            {unit.lessons.map((l) => {
              const state = l.completed && l.homeworkDone ? "done" : l.unlocked ? "open" : "locked";
              const body = (
                <>
                  <span className={`node node-${state}`} aria-hidden="true">
                    {state === "done" ? "✓" : state === "locked" ? <LockIcon /> : all.indexOf(l) + 1}
                  </span>
                  <span className="path-text">
                    <strong>{l.title}</strong>
                    <span className="muted small">
                      {state === "locked"
                        ? "Oldingi dars va uyga vazifani tugating"
                        : l.bestScore !== null
                          ? `Dars: ${l.bestScore}/${l.total}`
                          : l.goal}
                    </span>
                  </span>
                </>
              );
              return (
                <li key={l.id} className={`path-item ${current?.id === l.id ? "current" : ""}`}>
                  {l.unlocked ? (
                    <a href={`#/lesson/${l.id}`} className="path-link">{body}</a>
                  ) : (
                    <div className="path-link disabled" aria-disabled="true">{body}</div>
                  )}
                  {l.completed && (
                    <a href={`#/homework/${l.id}`} className={`hw-badge ${l.homeworkDone ? "done" : "todo"}`}>
                      {l.homeworkDone ? `Uyga vazifa: ${l.homeworkBest}/${l.homeworkTotal}` : "Uyga vazifa kutilmoqda"}
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </>
  );
}

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z" />
    </svg>
  );
}
