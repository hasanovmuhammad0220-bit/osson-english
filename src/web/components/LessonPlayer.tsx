import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, errorText, type PublicLesson, type PublicUser, type SubmitResult } from "../api";
import type { Exercise, Word } from "../../content/types";
import { isCorrect } from "../../content/answer";
import { speak, speechSupported, stopSpeaking } from "../speech";
import { TeacherChat } from "./TeacherChat";
import { WordIcon } from "./WordIcon";
import { Alphabet } from "./Alphabet";
import { BackButton } from "./ui/BackButton";
import { queryKeys } from "../queryClient";
import { gradedExercises } from "../../content/skills";
import { mixExercises, mixInside } from "../shuffle";
import { useAuth } from "../authStore";

type Phase =
  | { kind: "intro" }
  | { kind: "alphabet" }
  | { kind: "grammar" }
  | { kind: "words" }
  | { kind: "exercise"; index: number; checked: boolean }
  | { kind: "result"; result: SubmitResult };

interface Props {
  lessonId: string;
  onExit: () => void;
  onUserUpdate: (u: PublicUser) => void;
}

export function LessonPlayer({ lessonId, onExit, onUserUpdate }: Props) {
  // useQuery: "shu darsni serverdan olib kel va keshda saqla".
  // Avval useState + useEffect bilan 3 ta narsani o'zimiz boshqarardik (ma'lumot, xato, yuklanish).
  // Endi TanStack Query hammasini o'zi qiladi va natijani keshda saqlaydi.
  const lessonQuery = useQuery({
    queryKey: queryKeys.lesson(lessonId), // keshdagi nomi: ["lesson", "l01"]
    queryFn: async () => (await api.lesson(lessonId)).lesson, // ma'lumotni qanday olish
  });
  // Har kirishda (va "Qayta ishlash"da) mashqlar yangidan aralashtiriladi.
  // `round` o'zgarsa useMemo qayta ishlaydi va yangi tartib chiqadi.
  const [round, setRound] = useState(0);
  const lesson: PublicLesson | undefined = useMemo(
    () =>
      lessonQuery.data && {
        ...lessonQuery.data,
        exercises: mixExercises(lessonQuery.data.exercises, `mix:lesson:${lessonQuery.data.id}`),
        // Eshitish va yozish osondan qiyinga boradi — tartibi o'zgarmaydi, faqat variantlari aralashadi.
        skills: lessonQuery.data.skills && {
          listening: mixInside(lessonQuery.data.skills.listening),
          writing: mixInside(lessonQuery.data.skills.writing),
        },
      },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lessonQuery.data, round],
  );
  // Javobni yuborishdagi xato alohida saqlanadi (bu "olish" emas, "yuborish" — u keyingi darslarda useMutation bo'ladi).
  const [submitError, setSubmitError] = useState<string | null>(null);
  const error = lessonQuery.error ? errorText(lessonQuery.error) : submitError;
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  // Mashqlarni o'tkazib yuborish — faqat ruxsati bor foydalanuvchiga (bazada can_skip = 1).
  const canSkip = useAuth((s) => !!s.user?.canSkip);
  const [skipped, setSkipped] = useState(false);
  const [teacher, setTeacher] = useState<{ starter?: string } | null>(null);

  if (error) {
    return (
      <div className="lesson">
        <div className="alert" role="alert">{error}</div>
        <button className="btn" onClick={onExit}>Bosh sahifaga</button>
      </div>
    );
  }
  if (!lesson) return <div className="lesson"><p className="muted center">Yuklanmoqda...</p></div>;

  // Takrorlash testi: yangi so'zlar bosqichi yo'q (so'zlar 2-qismda — so'zlar testida).
  const isReview = lesson.kind === "review";
  // Dars qismlari: mashqlar, keyin (20-darsdan boshlab) eshitish va yozish. Hammasi bitta ro'yxatda ketadi.
  const parts = [
    { name: "Mashq", list: lesson.exercises },
    { name: "Eshitish", list: lesson.skills?.listening ?? [] },
    { name: "Yozish", list: lesson.skills?.writing ?? [] },
  ].filter((p) => p.list.length > 0);
  const all = gradedExercises(lesson);
  const exCount = all.length;
  /** Umumiy raqamdan qism nomi va qism ichidagi raqamni topadi: "Eshitish 2 / 4". */
  const place = (index: number) => {
    let i = index;
    for (const p of parts) {
      if (i < p.list.length) return `${p.name} ${i + 1} / ${p.list.length}`;
      i -= p.list.length;
    }
    return "";
  };
  const extra = lesson.alphabet ? 1 : 0;
  const wordsStep = isReview ? 0 : 1;
  const steps = exCount + 2 + wordsStep + extra;
  const stepNo =
    phase.kind === "intro" ? 0 : phase.kind === "alphabet" ? 1 : phase.kind === "grammar" ? 1 + extra
      : phase.kind === "words" ? 2 + extra
      : phase.kind === "exercise" ? 2 + wordsStep + extra + phase.index : steps;
  const pct = (stepNo / steps) * 100;

  async function finish() {
    setSubmitting(true);
    try {
      const result = await api.submit(lesson!.id, answers);
      onUserUpdate(result.user);
      setPhase({ kind: "result", result });
    } catch (e) {
      setSubmitError(errorText(e));
    } finally {
      setSubmitting(false);
    }
  }

  /** Oddiy mashqlarni o'tkazib yuborish: eshitish/yozish bo'lsa o'shanga, bo'lmasa uyga vazifaga o'tadi. */
  function skipExercises() {
    if (!lesson!.skills) {
      window.location.hash = `#/homework/${lesson!.id}`;
      return;
    }
    setSkipped(true);
    setPhase({ kind: "exercise", index: lesson!.exercises.length, checked: false });
  }

  function restart() {
    setSkipped(false);
    setRound((r) => r + 1); // qayta ishlashda ham savollar boshqa tartibda
    setAnswers({});
    setPhase({ kind: "exercise", index: 0, checked: false });
  }

  const askTeacher = (starter?: string) => setTeacher({ starter });

  return (
    <div className="lesson">
      <header className="lesson-top">
        <BackButton onClick={onExit} label="Darsdan chiqish">&larr; Chiqish</BackButton>
        <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <button className="teacher-fab" onClick={() => askTeacher()} aria-label="Ustozdan so'rash">
          <ChatIcon /> Ustoz
        </button>
      </header>

      {phase.kind === "intro" && isReview && (
        <section className="card">
          <p className="eyebrow">Takrorlash testi</p>
          <h1>{lesson.title}</h1>
          <p className="goal"><strong>Maqsad:</strong> {lesson.goal}</p>
          <ol className="plan">
            <li>Grammatika: 1–10-darslarning qisqa takrori</li>
            <li>1-qism: {exCount} ta grammatika savoli</li>
            <li>2-qism: so'zlar testi (1–10-darslardagi barcha so'zlar)</li>
          </ol>
          <button className="btn btn-primary btn-block" onClick={() => setPhase({ kind: "grammar" })}>Boshlash</button>
        </section>
      )}

      {phase.kind === "intro" && !isReview && (
        <section className="card">
          <p className="eyebrow">Yangi dars</p>
          <h1>{lesson.title}</h1>
          <p className="goal"><strong>Maqsad:</strong> {lesson.goal}</p>
          <ol className="plan">
            {lesson.alphabet && <li>Alifbo: 26 ta harf va ularning o'qilishi</li>}
            <li>Grammatika: ustoz bilan birga</li>
            <li>{lesson.words.length} ta yangi so'z</li>
            <li>{lesson.exercises.length} ta mashq</li>
            {lesson.skills && <li>Eshitish: {lesson.skills.listening.length} ta mashq</li>}
            {lesson.skills && <li>Yozish: {lesson.skills.writing.length} ta mashq</li>}
            <li>Uyga vazifa: so'z yodlash va yozma mashqlar</li>
          </ol>
          <button className="btn btn-primary btn-block" onClick={() => setPhase({ kind: lesson.alphabet ? "alphabet" : "grammar" })}>Boshlash</button>
        </section>
      )}

      {phase.kind === "alphabet" && (
        <section className="card">
          <p className="eyebrow">Alifbo</p>
          <h1>Ingliz alifbosi: 26 harf</h1>
          <Alphabet />
          <div className="teacher-cta">
            <p><strong>Harflar qanday o'qilishini ustoz o'zbek tilida tushuntiradi.</strong></p>
            <button className="btn" onClick={() => askTeacher("Ingliz alifbosini menga o'zbek tilida tushuntirib bering: unli va undosh harflar qanday o'qiladi?")}>
              <ChatIcon /> Ustoz tushuntirsin
            </button>
          </div>
          <button className="btn btn-primary btn-block" onClick={() => setPhase({ kind: "grammar" })}>Grammatikaga o'tish</button>
        </section>
      )}

      {phase.kind === "grammar" && (
        <section className="card">
          <p className="eyebrow">{isReview ? "Takrorlash" : "Grammatika"}</p>
          <h1>{lesson.grammar.topic}</h1>
          {lesson.grammar.image && <img className="grammar-img" src={lesson.grammar.image} alt="" />}
          <div className="tip">
            {lesson.grammar.explain.map((t, i) => <p key={i}>{t}</p>)}
          </div>
          <h2 className="sub">Misollar</h2>
          <ul className="examples">
            {lesson.grammar.examples.map((ex) => (
              <li key={ex.en}>
                <WordIcon icon={ex.icon} />
                <div className="grow">
                  <strong lang="en">{ex.en}</strong>
                  <span className="muted small">{ex.uz}</span>
                </div>
                <button className="sound-btn small-btn" onClick={() => speak(ex.en)} aria-label="Eshitish"><SpeakerIcon /></button>
              </li>
            ))}
          </ul>
          <div className="teacher-cta">
            <p><strong>Tushunmagan joyingiz bormi?</strong> Ustoz shu mavzuni o'zbek tilida tushuntirib beradi.</p>
            <button className="btn" onClick={() => askTeacher("Shu darsning grammatikasini menga oddiy qilib tushuntirib bering.")}>
              <ChatIcon /> Ustoz tushuntirsin
            </button>
          </div>
          <button className="btn btn-primary btn-block" onClick={() => setPhase(isReview ? { kind: "exercise", index: 0, checked: false } : { kind: "words" })}>
            {isReview ? "Testni boshlash" : "So'zlarga o'tish"}
          </button>
        </section>
      )}

      {phase.kind === "words" && (
        <section className="card">
          <p className="eyebrow">Yangi so'zlar</p>
          <h1>Eshiting va takrorlang</h1>
          {!speechSupported && <p className="muted small">Brauzeringiz ovozni qo'llamaydi. Talaffuz yozuvidan foydalaning.</p>}
          <WordList words={lesson.words} />
          <button className="btn btn-primary btn-block" onClick={() => setPhase({ kind: "exercise", index: 0, checked: false })}>
            Mashqlarga o'tish
          </button>
        </section>
      )}

      {phase.kind === "exercise" && (
        <ExerciseView
          key={`${round}:${all[phase.index].id}`}
          exercise={all[phase.index]}
          label={place(phase.index)}
          last={phase.index + 1 === exCount}
          value={answers[all[phase.index].id] ?? ""}
          checked={phase.checked}
          onChange={(v) => setAnswers((a) => ({ ...a, [all[phase.index].id]: v }))}
          onCheck={() => setPhase({ ...phase, checked: true })}
          onNext={() =>
            phase.index + 1 < exCount
              ? setPhase({ kind: "exercise", index: phase.index + 1, checked: false })
              : finish()
          }
          onAskTeacher={(q) => askTeacher(q)}
          onSkip={canSkip && !isReview && phase.index < lesson.exercises.length ? skipExercises : undefined}
          busy={submitting}
        />
      )}

      {phase.kind === "result" && (
        <section className="card center">
          <p className="eyebrow">{isReview ? "1-qism tugadi" : "Dars tugadi"}</p>
          <h1>{phase.result.passed ? "Ajoyib natija!" : skipped ? "Mashqlar o'tkazib yuborildi" : "Yana bir bor urinib ko'ring"}</h1>
          <p className="score">{phase.result.score} / {phase.result.total}</p>
          {parts.length > 1 && (
            <p className="muted small">
              {parts.map((p) => `${p.name === "Mashq" ? "Mashqlar" : p.name}: ${p.list.filter((e) => phase.result.results[e.id]?.correct).length}/${p.list.length}`).join(" · ")}
            </p>
          )}
          {phase.result.passed ? (
            <p>+{phase.result.xpGained} XP &middot; Seriya: {phase.result.user.streak} kun</p>
          ) : phase.result.homeworkUnlocked ? null : (
            <p className="muted">{isReview ? "2-qism (so'zlar testi)" : "Uyga vazifa"} ochilishi uchun kamida 70% to'g'ri javob kerak.</p>
          )}
          <div className="stack">
            {phase.result.homeworkUnlocked && (
              <a className="btn btn-primary btn-block" href={`#/homework/${lesson.id}`}>{isReview ? "2-qism: so'zlar testiga o'tish" : "Uyga vazifaga o'tish"}</a>
            )}
            <button className="btn btn-block" onClick={restart}>Qayta ishlash</button>
            <button className="btn btn-block" onClick={onExit}>Bosh sahifa</button>
          </div>
        </section>
      )}

      {teacher && <TeacherChat lessonId={lesson.id} starter={teacher.starter} onClose={() => setTeacher(null)} />}
    </div>
  );
}

/** Ikki so'z orasidagi kichik pauza (ms), o'quvchi takrorlab olishi uchun. */
const PAUSE_BETWEEN_WORDS = 900;

export function WordList({ words }: { words: Word[] }) {
  // playing: hozir qaysi so'z aytilyapti (raqami). null = hech narsa aytilmayapti.
  const [playing, setPlaying] = useState<number | null>(null);
  // useRef: qayta chizishni (render) chaqirmaydigan "xotira qutisi".
  // Har bir "Hammasini tinglash" bosilganda yangi raqam olinadi; eski sikl buni ko'rib to'xtaydi.
  const runId = useRef(0);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  // Sahifadan chiqib ketilsa (komponent o'chsa) ovozni to'xtatamiz.
  useEffect(() => () => {
    runId.current++;
    stopSpeaking();
  }, []);

  function stop() {
    runId.current++;
    stopSpeaking();
    setPlaying(null);
  }

  async function playAll() {
    const id = ++runId.current;
    for (let i = 0; i < words.length; i++) {
      if (runId.current !== id) return; // boshqa tugma bosildi — to'xtaymiz
      setPlaying(i);
      itemRefs.current[i]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      await speak(words[i].en); // so'z aytilib bo'lguncha kutamiz
      await new Promise((r) => setTimeout(r, PAUSE_BETWEEN_WORDS));
    }
    if (runId.current === id) setPlaying(null);
  }

  function playOne(i: number) {
    runId.current++; // "hammasini" rejimi bo'lsa to'xtatadi
    setPlaying(null);
    speak(words[i].en);
  }

  const isPlaying = playing !== null;

  return (
    <>
      {speechSupported && words.length > 1 && (
        <button
          className={`btn btn-block play-all${isPlaying ? " active" : ""}`}
          onClick={isPlaying ? stop : playAll}
          aria-pressed={isPlaying}
        >
          {isPlaying ? (
            <>&#9632; To'xtatish ({playing + 1}/{words.length})</>
          ) : (
            <><SpeakerIcon /> Hammasini tinglash</>
          )}
        </button>
      )}
      <ul className="words">
        {words.map((w, i) => (
          <li
            key={w.en}
            ref={(el) => { itemRefs.current[i] = el; }}
            className={`word${playing === i ? " playing" : ""}`}
          >
            <WordIcon icon={w.icon} />
            <div className="word-text">
              <strong lang="en">{w.en}</strong>
              <span className="muted small">[{w.say}] &middot; {w.uz}</span>
            </div>
            <button className="sound-btn" onClick={() => playOne(i)} aria-label={`${w.en} so'zini eshitish`}>
              <SpeakerIcon />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

interface ExerciseProps {
  exercise: Exercise;
  /** Masalan: "Eshitish 2 / 4". */
  label: string;
  /** Darsdagi oxirgi savolmi. */
  last: boolean;
  value: string;
  checked: boolean;
  busy: boolean;
  onChange: (v: string) => void;
  onCheck: () => void;
  onNext: () => void;
  onAskTeacher: (q: string) => void;
  /** Berilgan bo'lsa "O'tkazib yuborish" tugmasi chiqadi. */
  onSkip?: () => void;
}

function ExerciseView({ exercise, label, last, value, checked, busy, onChange, onCheck, onNext, onAskTeacher, onSkip }: ExerciseProps) {
  const correct = checked && isCorrect(exercise, value);
  const promptText =
    exercise.type === "listen" ? `Eshitish mashqi: "${exercise.audio}"${exercise.question ? ` Savol: ${exercise.question}` : ""}`
      : exercise.type === "dictation" ? `Eshitib yozish: "${exercise.audio}"`
      : exercise.prompt;

  useEffect(() => {
    if (exercise.type !== "listen" && exercise.type !== "dictation") return;
    speak(exercise.audio);
    return stopSpeaking; // keyingi savolga o'tilsa, eski ovoz davom etmasin
  }, [exercise]);

  return (
    <section className="card">
      <p className="eyebrow">{label}</p>
      <ExercisePrompt exercise={exercise} />
      <ExerciseInput exercise={exercise} value={value} disabled={checked} onChange={onChange} showResult={checked} onEnter={() => value && !checked && onCheck()} />

      {checked ? (
        <div className={`feedback ${correct ? "ok" : "bad"}`} role="status">
          <strong>{correct ? "To'g'ri! Barakalla." : "Noto'g'ri."}</strong>
          {!correct && <span> To'g'ri javob: <span lang="en">{exercise.answer}</span></span>}
          {"uz" in exercise && exercise.uz && (
            <p className="transcript">
              <span lang="en">{exercise.audio}</span>
              <span className="small">{exercise.uz}</span>
            </p>
          )}
          {!correct && (
            <button
              className="link block"
              onClick={() => onAskTeacher(`Mashq: ${promptText}. Men "${value}" deb javob berdim, to'g'risi "${exercise.answer}". Nega xato ekanini tushuntirib bering.`)}
            >
              Nega xato? Ustozdan so'rash
            </button>
          )}
          <button className="btn btn-primary btn-block" onClick={onNext} disabled={busy}>
            {last ? (busy ? "Yuborilmoqda..." : "Natijani ko'rish") : "Davom etish"}
          </button>
        </div>
      ) : (
        <button className="btn btn-primary btn-block" onClick={onCheck} disabled={!value.trim()}>Tekshirish</button>
      )}
      {onSkip && <button className="btn btn-block" onClick={onSkip}>Mashqlarni o'tkazib yuborish</button>}
    </section>
  );
}

type AnyExercise = Exercise | (Omit<Exercise, "answer"> & { type: Exercise["type"] });

export function ExercisePrompt({ exercise }: { exercise: AnyExercise }) {
  const ex = exercise as Exercise;
  if (ex.type === "listen" || ex.type === "dictation") {
    const title = ex.type === "listen" ? ex.question ?? "Eshiting va ma'nosini tanlang"
      : ex.gap ? "Eshiting va bo'sh joydagi so'zni yozing" : "Eshiting va gapni yozing";
    return (
      <>
        <h1>{title}</h1>
        {ex.type === "dictation" && ex.gap && <p className="gap-line" lang="en">{ex.gap}</p>}
        <div className="row">
          <button className="btn sound-big" onClick={() => speak(ex.audio)}><SpeakerIcon /> Eshitish</button>
          <button className="btn" onClick={() => speak(ex.audio, true)}>Sekin</button>
        </div>
        {!speechSupported && <p className="muted small">Ovoz yo'q. So'z: <strong lang="en">{ex.audio}</strong></p>}
      </>
    );
  }
  return <h1>{ex.prompt}</h1>;
}

interface InputProps {
  exercise: AnyExercise;
  value: string;
  disabled: boolean;
  showResult: boolean;
  onChange: (v: string) => void;
  onEnter?: () => void;
}

export function ExerciseInput({ exercise, value, disabled, showResult, onChange, onEnter }: InputProps) {
  const ex = exercise as Exercise;
  if (ex.type === "order") {
    return <OrderInput words={ex.words} value={value} disabled={disabled} onChange={onChange} />;
  }
  if (ex.type === "write" || ex.type === "dictation") {
    return (
      <input
        className="write-input"
        lang="en"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={120}
        value={value}
        disabled={disabled}
        placeholder="Inglizcha yozing..."
        aria-label="Javob"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onEnter?.();
        }}
      />
    );
  }
  const hasAnswer = showResult && "answer" in ex;
  const correct = hasAnswer && isCorrect(ex, value);
  return (
    <div className="options" role="radiogroup">
      {ex.options.map((opt) => {
        const selected = value === opt;
        let cls = "option";
        if (selected) cls += " selected";
        if (hasAnswer && opt === ex.answer) cls += " right";
        if (hasAnswer && selected && !correct) cls += " wrong";
        return (
          <button key={opt} role="radio" aria-checked={selected} className={cls} disabled={disabled} onClick={() => onChange(opt)}>
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function OrderInput({ words, value, disabled, onChange }: { words: string[]; value: string; disabled: boolean; onChange: (v: string) => void }) {
  // Tanlangan so'zlar indekslari (bir xil so'z ikki marta bo'lsa ham ishlaydi).
  const [picked, setPicked] = useState<number[]>([]);
  const sentence = useMemo(() => picked.map((i) => words[i]).join(" "), [picked, words]);

  useEffect(() => {
    if (sentence !== value) onChange(sentence);
  }, [sentence, value, onChange]);

  return (
    <div className="order">
      <div className="order-line" aria-label="Sizning gapingiz">
        {picked.length === 0 && <span className="muted small">So'zlarni bosib gap tuzing</span>}
        {picked.map((i, pos) => (
          <button key={`${i}-${pos}`} className="chip" disabled={disabled} onClick={() => setPicked((p) => p.filter((_, k) => k !== pos))}>
            {words[i]}
          </button>
        ))}
      </div>
      <div className="order-bank">
        {words.map((w, i) => (
          <button key={i} className="chip" disabled={disabled || picked.includes(i)} onClick={() => setPicked((p) => [...p, i])}>
            {w}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SpeakerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4zM16 8.5a5 5 0 0 1 0 7l-1.4-1.4a3 3 0 0 0 0-4.2zM18.5 6a8.5 8.5 0 0 1 0 12l-1.4-1.4a6.5 6.5 0 0 0 0-9.2z" />
    </svg>
  );
}

export function ChatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    </svg>
  );
}
