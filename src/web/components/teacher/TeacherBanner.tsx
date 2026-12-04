import type { CSSProperties } from "react";
import "./teacher-banner.css";

/* TeacherBanner — Ustoz oynasining tepasidagi jonli banner.
   Fon (sinf xonasi) va robot — Higgsfield'da yaratilgan alohida rasmlar (robot fonsiz).
   Gap pufaklari va ovoz to'lqinlari HTML/CSS: matn har doim tiniq, rasm sifati buzilmaydi.

   state — ustozning hozirgi holati. Banner shunga qarab o'zgaradi:
     idle      → robot sekin suzadi, pufaklar navbat bilan chiqadi
     listening → (ovozli rejim) sizni tinglayapti: to'lqinlar sekin "nafas oladi"
     speaking  → (ovozli rejim) gapiryapti: to'lqinlar tez, robot jonliroq
     thinking  → (yozma rejim) javob yozyapti: "..." pufagi */
export type TeacherState = "idle" | "listening" | "speaking" | "thinking";

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const BUBBLES = [
  { text: "Hi! 👋", side: "left", delay: 0 },
  { text: "How are you?", side: "right", delay: 3 },
  { text: "Salom → Hello", side: "left", delay: 6 },
] as const;

export function TeacherBanner({ state }: { state: TeacherState }) {
  return (
    // aria-hidden: bezak. Holat matni (Onlayn / Gapirmoqda...) sarlavhada ekran o'quvchi uchun bor.
    // [@media(max-height:560px)]:hidden — juda past ekranda (telefon yotiq holatda) chatga joy qoldiramiz.
    <div aria-hidden="true"
      className={`tb-${state} pointer-events-none relative my-2 aspect-[3/1] w-full shrink-0 overflow-hidden rounded-2xl select-none [@media(max-height:560px)]:hidden`}>
      <img src="/img/teacher-bg-1200.webp" srcSet="/img/teacher-bg-600.webp 600w, /img/teacher-bg-1200.webp 1200w"
        sizes="(max-width: 640px) 100vw, 560px" width={1200} height={400} alt="" decoding="async"
        className="absolute inset-0 h-full w-full object-cover" />
      {/* Fonni sal yumshatamiz: robot va pufaklar ajralib tursin */}
      <div className="absolute inset-0 bg-gradient-to-t from-white/35 to-transparent dark:from-[#0b1120]/30" />

      {/* Robot va uning orqasidagi ovoz to'lqinlari — markazda */}
      <div className="absolute bottom-[4%] left-1/2 h-[92%] -translate-x-1/2" style={{ aspectRatio: "340 / 420" }}>
        {[0, 1, 2].map((i) => (
          <span key={i} className="tb-ring absolute top-[8%] left-1/2 -ml-[60%] aspect-square w-[120%] rounded-full border-2 border-sky-400/70 bg-sky-300/10"
            style={{ "--delay": `${-i * 0.4 * (state === "speaking" ? 1 : 3)}s` } as Vars} />
        ))}
        <img src="/img/teacher-robot.webp" alt="" width={340} height={420} decoding="async"
          className="tb-robot relative h-full w-auto max-w-none drop-shadow-[0_8px_10px_rgba(30,64,175,.25)]" />
      </div>

      {/* Gap pufaklari: "thinking" holatida o'rniga "..." */}
      {state === "thinking" ? (
        <Bubble side="right" style={{ opacity: 1 }}>
          <span className="flex gap-1 py-1">
            {[0, 1, 2].map((i) => <span key={i} className="tb-dot size-1.5 rounded-full bg-[#1e40af]" style={{ "--delay": `${i * 0.15}s` } as Vars} />)}
          </span>
        </Bubble>
      ) : (
        BUBBLES.map((b) => (
          <Bubble key={b.text} side={b.side} className="tb-bubble" style={{ "--delay": `${b.delay}s` } as Vars}>{b.text}</Bubble>
        ))
      )}
    </div>
  );
}

function Bubble({ side, className = "", style, children }: { side: "left" | "right"; className?: string; style?: CSSProperties; children: React.ReactNode }) {
  // Chap pufak robotning chap tomonida, o'ng pufak o'ng tomonida (robot yuzi balandligida)
  const pos = side === "left" ? "right-[60%] top-[14%]" : "left-[60%] top-[22%]";
  return (
    <span className={`absolute ${pos} rounded-2xl bg-white/95 px-3 py-1.5 text-sm font-extrabold whitespace-nowrap text-[#1e40af] shadow-[0_6px_14px_rgba(15,23,42,.18)] ${className}`} style={style}>
      {children}
      <span className={`absolute -bottom-1 size-2.5 rotate-45 bg-white/95 ${side === "left" ? "right-4" : "left-4"}`} />
    </span>
  );
}
