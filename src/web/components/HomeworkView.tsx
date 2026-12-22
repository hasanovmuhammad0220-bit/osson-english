import { useEffect, useState } from "react";
import { api, errorText, type HomeworkData, type PublicUser, type SubmitResult } from "../api";
import { speak } from "../speech";
import { ChatIcon, ExerciseInput, ExercisePrompt, SpeakerIcon } from "./LessonPlayer";
import { TeacherChat } from "./TeacherChat";
import { WordIcon } from "./WordIcon";
import { BackButton } from "./ui/BackButton";
import { mixCards, mixExercises } from "../shuffle";

type Phase = "memorize" | "practice" | "result";

/**
 * Ustoz ochilganda o'quvchi nomidan yuboriladigan birinchi xabar.
 * Ovozli ustoz ham, yozma ustoz ham shu xabardan nima qilishni tushunadi.
 */
const QUIZ_STARTER = "Uy vazifasidagi so'zlarni mendan birma-bir so'rang. Oxirida natijamni ayting.";

/**
 * Uyga vazifa: 1) so'zlarni kartochkalar bilan yodlash, 2) javobi ko'rinmaydigan mashqlar.
 * Javoblarni faqat server tekshiradi, natijada to'g'ri javoblar ko'rsatiladi.
 */
export function HomeworkView({ lessonId, onExit, onUserUpdate }: { lessonId: string; onExit: () => void; onUserUpdate: (u: PublicUser) => void }) {
  const [data, setData] = useState<HomeworkData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("memorize");
  const [card, setCard] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [busy, setBusy] = useState(false);
  // true bo'lsa ustoz oynasi ochiq: u uy vazifasi so'zlarini so'raydi.
  const [quizOpen, setQuizOpen] = useState(false);

  // Har kirishda kartochkalar va savollar (variantlari bilan) yangidan aralashtiriladi.
  // Javoblar savol id'si bo'yicha yuboriladi, shuning uchun server baholashi o'zgarmaydi.
  const mix = (d: HomeworkData): HomeworkData => ({
    ...d,
    homework: {
      memorize: mixCards(d.homework.memorize, `mix:hw-cards:${lessonId}`),
      exercises: mixExercises(d.homework.exercises, `mix:hw:${lessonId}`),
    },
  });

  useEffect(() => {
    api.homework(lessonId).then((d) => setData(mix(d))).catch((e) => setError(errorText(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  if (error) {
    return (
      <div className="lesson">
        <div className="alert" role="alert">{error}</div>
        <button className="btn" onClick={onExit}>Bosh sahifaga</button>
      </div>
    );
  }
  if (!data) return <div className="lesson"><p className="muted center">Yuklanmoqda...</p></div>;

  const { memorize, exercises } = data.homework;
  // Takrorlash testining 2-qismi ham shu sahifada ochiladi — faqat matnlar boshqacha.
  const isReview = data.kind === "review";
  const answered = exercises.filter((e) => (answers[e.id] ?? "").trim()).length;

  async function submit() {
    setBusy(true);
    try {
      const r = await api.submitHomework(lessonId, answers);
      onUserUpdate(r.user);
      setResult(r);
      setPhase("result");
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const w = memorize[card];

  return (
    <div className="lesson">
      <header className="lesson-top">
        <BackButton onClick={onExit} label="Chiqish">&larr; Chiqish</BackButton>
        <div className="hw-title">
          <span className="eyebrow">{isReview ? "2-qism: so'zlar testi" : "Uyga vazifa"}</span>
          <strong>{data.title}</strong>
        </div>
        <button className="teacher-fab" onClick={() => setQuizOpen(true)} aria-label="Ustoz so'zlarni so'rasin">
          <ChatIcon /> Ustoz
        </button>
      </header>

      {phase === "memorize" && (
        <section className="card">
          <p className="eyebrow">1-qadam. {isReview ? "So'zlarni takrorlang" : "So'zlarni yodlang"} ({card + 1} / {memorize.length})</p>
          {isReview && (
            // So'zlar ko'p — tayyor bo'lgan o'quvchi kartochkalarni o'tkazib, darhol testga o'ta oladi.
            <button className="btn btn-primary btn-block" onClick={() => setPhase("practice")}>Testga o'tish ({exercises.length} savol)</button>
          )}
          <button
            className={`flashcard ${flipped ? "flipped" : ""}`}
            onClick={() => {
              setFlipped((f) => !f);
              if (!flipped) speak(w.en);
            }}
            aria-label="Kartochkani aylantirish"
          >
            <WordIcon icon={w.icon} size="lg" />
            <span className="flash-uz">{w.uz}</span>
            {flipped ? (
              <span className="flash-en" lang="en">{w.en} <span className="muted small">[{w.say}]</span></span>
            ) : (
              <span className="muted small">Inglizchasini eslang, keyin bosing</span>
            )}
          </button>
          <div className="row spread">
            <button className="btn" disabled={card === 0} onClick={() => { setCard(card - 1); setFlipped(false); }}>Oldingi</button>
            <button className="btn sound-big" onClick={() => speak(w.en)}><SpeakerIcon /></button>
            {card + 1 < memorize.length ? (
              <button className="btn" onClick={() => { setCard(card + 1); setFlipped(false); }}>Keyingi</button>
            ) : (
              <button className="btn btn-primary" onClick={() => setPhase("practice")}>{isReview ? "Testga" : "Mashqlarga"}</button>
            )}
          </div>
          {/* Ustoz so'zlarni so'raydi: kartochkadan keyin o'zini tekshirish uchun. Test o'z joyida qoladi. */}
          <div className="teacher-cta">
            <p><strong>Ustoz so'raydi</strong></p>
            <p className="muted small">
              Ustoz bu so'zlarni sizdan birma-bir so'raydi: o'zbekchasini aytadi, siz inglizchasini aytasiz yoki yozasiz.
              {` Hammasi ${memorize.length} ta so'z.`}
              {memorize.length > 60 ? " So'z ko'p: to'xtasangiz, ustoz qaysi raqamda qolganingizni aytadi, keyin \"N-so'zdan davom\" deb yozing." : ""}
            </p>
            <button className="btn btn-primary btn-block" onClick={() => setQuizOpen(true)}>
              <ChatIcon /> Ustoz so'zlarni so'rasin
            </button>
          </div>
          <details className="all-words">
            <summary>Barcha so'zlar ro'yxati</summary>
            <ul>
              {memorize.map((m) => <li key={m.en}><strong lang="en">{m.en}</strong> &mdash; {m.uz}</li>)}
            </ul>
          </details>
        </section>
      )}

      {phase === "practice" && (
        <section className="card">
          <p className="eyebrow">2-qadam. {isReview ? "Test" : "Mashqlar"} ({answered} / {exercises.length})</p>
          <p className="muted small">Hammasiga javob bering, keyin tekshirishga yuboring. Kamida 70% bo'lsa keyingi dars ochiladi.</p>
          <ol className="hw-list">
            {exercises.map((ex) => (
              <li key={ex.id} className="hw-item">
                <ExercisePrompt exercise={ex} />
                <ExerciseInput
                  exercise={ex}
                  value={answers[ex.id] ?? ""}
                  disabled={busy}
                  showResult={false}
                  onChange={(v) => setAnswers((a) => (a[ex.id] === v ? a : { ...a, [ex.id]: v }))}
                />
              </li>
            ))}
          </ol>
          <button className="btn btn-primary btn-block" onClick={submit} disabled={busy || answered === 0}>
            {busy ? "Tekshirilmoqda..." : "Tekshirishga yuborish"}
          </button>
          <button className="btn btn-block" onClick={() => setPhase("memorize")}>So'zlarni yana ko'rish</button>
        </section>
      )}

      {phase === "result" && result && (
        <section className="card">
          <div className="center">
            <p className="eyebrow">{isReview ? "So'zlar testi natijasi" : "Uyga vazifa natijasi"}</p>
            <h1>{result.passed ? (isReview ? "Takrorlash testi topshirildi!" : "Uyga vazifa bajarildi!") : "Yana biroz mashq qiling"}</h1>
            <p className="score">{result.score} / {result.total}</p>
            {result.passed ? <p>+{result.xpGained} XP</p> : <p className="muted">Keyingi dars uchun kamida 70% kerak.</p>}
          </div>
          <ol className="hw-review">
            {exercises.map((ex) => {
              const r = result.results[ex.id];
              return (
                <li key={ex.id} className={r?.correct ? "ok" : "bad"}>
                  <span>{"prompt" in ex ? ex.prompt : `Eshitish: ${"audio" in ex ? ex.audio : ""}`}</span>
                  <span className="small">
                    Siz: <em>{answers[ex.id] || "—"}</em>
                    {!r?.correct && <> &middot; To'g'ri: <strong lang="en">{r?.answer}</strong></>}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="stack">
            {result.nextLessonId && <a className="btn btn-primary btn-block" href={`#/lesson/${result.nextLessonId}`}>Keyingi dars</a>}
            {!result.passed && (
              <button className="btn btn-primary btn-block" onClick={() => { setAnswers({}); setData(mix(data)); setPhase("memorize"); setCard(0); setFlipped(false); }}>
                Qaytadan bajarish
              </button>
            )}
            {!result.passed && (
              <button className="btn btn-block" onClick={() => setQuizOpen(true)}>
                <ChatIcon /> Ustoz bilan so'zlarni takrorlash
              </button>
            )}
            <button className="btn btn-block" onClick={onExit}>Bosh sahifa</button>
          </div>
        </section>
      )}

      {quizOpen && (
        <TeacherChat lessonId={lessonId} focus="homework" starter={QUIZ_STARTER} onClose={() => setQuizOpen(false)} />
      )}
    </div>
  );
}
