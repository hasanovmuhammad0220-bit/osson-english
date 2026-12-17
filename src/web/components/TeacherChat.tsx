import { useEffect, useRef, useState } from "react";
import { ApiError, api, errorText, type TeacherFocus } from "../api";
import { BackButton } from "./ui/BackButton";
import { TeacherBanner } from "./teacher/TeacherBanner";

interface Msg {
  role: "user" | "teacher";
  text: string;
}

type Status = "idle" | "connecting" | "ready" | "error" | "ended";

/** ElevenLabs SDK faqat ustoz ochilganda yuklanadi (asosiy sahifa yengil qoladi). */
type TextConv = { sendUserMessage(t: string): void; endSession(): Promise<void> };
type Mode = "text" | "voice";

/** Ovoz worklet'lari o'z domenimizdan (qattiq CSP uchun), tools/copy-vendor.mjs ko'chiradi. */
const WORKLETS = {
  workletPaths: {
    rawAudioProcessor: "/vendor/elevenlabs/raw-audio-processor.js",
    audioConcatProcessor: "/vendor/elevenlabs/audio-concat-processor.js",
  },
  libsampleratePath: "/vendor/elevenlabs/libsamplerate.worklet.js",
};

/**
 * AI ustoz bilan matnli chat. Ulanish serverdan olingan bir martalik signed URL orqali:
 * ElevenLabs API kaliti brauzerga hech qachon tushmaydi.
 */
export function TeacherChat({ lessonId, onClose, starter, focus }: {
  lessonId: string;
  onClose: () => void;
  /** Suhbat ochilishi bilan o'quvchi nomidan yuboriladigan birinchi xabar. */
  starter?: string;
  /** "homework" bo'lsa ustoz uy vazifasi so'zlarini birma-bir so'raydi. */
  focus?: TeacherFocus;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [mode, setMode] = useState<Mode>("voice");
  const [speaking, setSpeaking] = useState(false);
  const [vipNeeded, setVipNeeded] = useState(false);
  const conv = useRef<TextConv | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pendingStarter = useRef(starter);

  useEffect(() => {
    let cancelled = false;
    if (mode === "text") {
      // Yozma rejim: har bir savol serverga (Gemini) yuboriladi, doimiy ulanish kerak emas.
      setStatus("ready");
      if (pendingStarter.current) {
        const first = pendingStarter.current;
        pendingStarter.current = undefined;
        queueMicrotask(() => send(first));
      }
      return () => { cancelled = true; };
    }
    (async () => {
      setStatus("connecting");
      try {
        const session = await api.teacherSession(lessonId, focus);
        const { Conversation } = await import("@elevenlabs/client");
        const voice = mode === "voice";
        const c = await Conversation.startSession({
          signedUrl: session.signedUrl,
          ...(voice
            ? { ...WORKLETS, onModeChange: ({ mode: m }: { mode: string }) => setSpeaking(m === "speaking") }
            : { textOnly: true, overrides: { conversation: { textOnly: true } } }),
          dynamicVariables: session.dynamicVariables,
          onMessage: ({ message, role }) => {
            if (!message) return;
            setMsgs((m) => [...m, { role: role === "user" ? "user" : "teacher", text: message }]);
            if (role !== "user") setWaiting(false);
          },
          onError: () => setError("Ustoz bilan aloqa uzildi."),
          onDisconnect: () => setStatus((s) => (s === "error" ? s : "ended")),
        });
        if (cancelled) {
          await c.endSession();
          return;
        }
        conv.current = c as unknown as TextConv;
        setStatus("ready");
        if (pendingStarter.current) {
          send(pendingStarter.current);
          pendingStarter.current = undefined;
        }
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.code === "vip_required") {
          setVipNeeded(true);
          setStatus("idle");
          return;
        }
        setStatus("error");
        const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "NotFoundError");
        setError(denied
          ? "Mikrofonga ruxsat berilmadi. Ruxsat bering yoki \"Yozish\" rejimiga o'ting."
          : errorText(e));
      }
    })();
    return () => {
      cancelled = true;
      conv.current?.endSession().catch(() => undefined);
      conv.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, mode, focus]);

  function switchMode(next: Mode) {
    if (next === mode) return;
    conv.current?.endSession().catch(() => undefined);
    conv.current = null;
    setError(null);
    setSpeaking(false);
    setWaiting(false);
    setStatus("idle");
    setMode(next);
  }

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [msgs, waiting]);

  const history = useRef<Msg[]>([]);
  useEffect(() => { history.current = msgs; }, [msgs]);

  async function send(text: string) {
    const t = text.trim().slice(0, 500);
    if (!t) return;
    if (mode === "text") {
      if (waiting) return;
      const next: Msg[] = [...history.current, { role: "user", text: t }];
      history.current = next;
      setMsgs(next);
      setWaiting(true);
      setError(null);
      try {
        const { reply } = await api.teacherChat(lessonId, next.slice(-20), focus);
        setMsgs((m) => [...m, { role: "teacher", text: reply }]);
      } catch (e) {
        if (e instanceof ApiError && e.code === "vip_required") setVipNeeded(true);
        else setError(errorText(e));
      } finally {
        setWaiting(false);
      }
      return;
    }
    if (!conv.current) return;
    setMsgs((m) => [...m, { role: "user", text: t }]);
    setWaiting(true);
    conv.current.sendUserMessage(t);
  }

  return (
    <div className="teacher-backdrop" role="dialog" aria-modal="true" aria-label="Ustoz bilan chat">
      <div className="teacher">
        <header className="teacher-head">
          <span className="teacher-avatar" aria-hidden="true">U</span>
          <div>
            <strong>Ustoz</strong>
            <span className="muted small">
              {focus === "homework" && !vipNeeded && status === "ready" ? "So'zlarni so'rayapti · " : ""}
              {vipNeeded ? "Faqat VIP" : status === "connecting" ? "Ulanmoqda..."
                : status === "ready" ? (mode === "voice" ? (speaking ? "Gapirmoqda..." : "Tinglayapti, gapiring") : "Onlayn")
                : status === "ended" ? "Suhbat tugadi" : ""}
            </span>
          </div>
          <BackButton onClick={onClose} label="Yopish">&times; Yopish</BackButton>
        </header>
        <div className="tabs teacher-modes" role="tablist" aria-label="Suhbat turi">
          <button role="tab" aria-selected={mode === "voice"} className={mode === "voice" ? "active" : ""} onClick={() => switchMode("voice")}>
            Ovoz bilan
          </button>
          <button role="tab" aria-selected={mode === "text"} className={mode === "text" ? "active" : ""} onClick={() => switchMode("text")}>
            Yozish
          </button>
        </div>
        {/* Jonli banner: robot va ovoz to'lqinlari ustozning holatini ko'rsatadi (oldingi doira o'rnida) */}
        {!vipNeeded && (
          <TeacherBanner state={
            mode === "voice" && status === "ready" ? (speaking ? "speaking" : "listening")
              : mode === "text" && waiting ? "thinking" : "idle"
          } />
        )}

        {vipNeeded ? (
          <div className="vip-card">
            <span className="vip-badge">VIP</span>
            <h2>Ustoz bilan savol-javob VIP uchun</h2>
            <p>VIP foydalanuvchilar ustozdan ovoz bilan yoki yozib istalgan savolni so'rashi mumkin: grammatika, talaffuz, uy vazifasi bo'yicha yordam.</p>
            <p className="muted small">VIP olish tez orada saytda ochiladi. Hozircha darslar, alifbo va uy vazifalari hammaga bepul.</p>
            <button className="btn btn-primary btn-block" onClick={onClose}>Darsga qaytish</button>
          </div>
        ) : (<>
        <div className="teacher-list" ref={listRef} aria-live="polite">
          {msgs.length === 0 && status === "connecting" && <p className="muted small center">Ustoz ulanmoqda...</p>}
          {msgs.map((m, i) => (
            <div key={i} className={`bubble ${m.role}`}>{m.text}</div>
          ))}
          {waiting && <div className="bubble teacher typing">yozmoqda...</div>}
          {error && <div className="alert" role="alert">{error}</div>}
        </div>

        <form
          className="teacher-form"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
            setInput("");
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={mode === "voice" ? "Gapiring yoki shu yerga yozing..." : "Savolingizni yozing..."}
            maxLength={500}
            disabled={status !== "ready"}
            aria-label="Savol"
          />
          <button className="btn btn-primary" type="submit" disabled={status !== "ready" || !input.trim()}>Yuborish</button>
        </form>
        </>)}
        <p className="muted tiny center">Ustoz o'zbek tilida tushuntiradi. U sun'iy intellekt, shaxsiy ma'lumot aytmang.</p>
      </div>
    </div>
  );
}
