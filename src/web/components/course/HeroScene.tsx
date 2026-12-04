import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./hero-scene.css";

/* HeroScene — bosh sahifadagi "3D Education" rasmli banner va uning ustidagi jonli qatlamlar.

   Muhim: asosiy rasm BITTA qatlam. Globus va A, B, C harflari undan olib tashlangan va alohida
   fonsiz rasmlar sifatida (hero-globe.webp, hero-letter-*.webp) aynan o'sha joyga qaytarilgan —
   shuning uchun ular mustaqil harakatlana oladi. Kitoblar fonda qoladi (globus ularning ustida turadi). Qolganlari uchun rasm USTIGA yengil SVG/CSS elementlar qo'yamiz:
     • rasmdagi yulduzlar ustida uchqunlar (yulduzlar "yaltiraydi")
     • orbita bo'ylab aylanadigan nur nuqtasi va samolyot izidagi nur
     • suzuvchi 3D sharchalar, sekin suzuvchi bulutlar
     • sichqoncha parallaksi (kompyuterda)
   Hamma joylashuvlar rasmning o'z koordinatalarida (1672×941) — banner har qanday
   kenglikda bo'lsa ham elementlar rasmdagi joyiga to'g'ri tushadi. */

const W = 1672;
const H = 941;
type Vars = CSSProperties & Record<`--${string}`, string | number>;

// Rasmdagi yulduzlar joylashuvi (piksel, rasm koordinatasida)
const STARS = [
  { x: 366, y: 62, d: 3.2, delay: 0 },
  { x: 437, y: 308, d: 4.1, delay: 1.3 },
  { x: 1134, y: 152, d: 3.6, delay: 0.6 },
  { x: 1385, y: 431, d: 4.4, delay: 2.1 },
  { x: 1118, y: 612, d: 3.8, delay: 1.7 },
];

// Yangi (rasmda yo'q) suzuvchi sharchalar: joyi foizda, harakat yo'nalishi px da
// Alohida harflar (Higgsfield'da yaratilgan, fonsiz). Asosiy rasmdagi eski harflar o'chirilgan,
// bular aynan o'sha joyda turadi. x/y/w — rasmga nisbatan foiz; rot/lift/dur — har birining o'z harakati.
const LETTERS = [
  { src: "a", x: 5.58, y: 6.43, w: 8.34, rotA: "-4deg", rotB: "5deg", lift: "-9%", drift: "3%", dur: 6.2, delay: 0 },
  { src: "b-purple", x: 73.29, y: 4.68, w: 6.77, rotA: "6deg", rotB: "-4deg", lift: "-11%", drift: "-4%", dur: 7.4, delay: 1.1 },
  { src: "c", x: 87.37, y: 34.64, w: 7.2, rotA: "-6deg", rotB: "4deg", lift: "-10%", drift: "2%", dur: 6.8, delay: 2.3 },
  { src: "b-yellow", x: 1.53, y: 77.9, w: 7.22, rotA: "3deg", rotB: "-5deg", lift: "-7%", drift: "4%", dur: 5.6, delay: 0.6 },
];

const PARTICLES = [
  { x: 44, y: 24, s: 12, dx: "10px", dy: "-12px", d: 8 },
  { x: 72, y: 36, s: 9, dx: "-8px", dy: "10px", d: 9 },
  { x: 50, y: 80, s: 14, dx: "12px", dy: "-8px", d: 10 },
  { x: 38, y: 58, s: 8, dx: "-6px", dy: "-10px", d: 7 },
  { x: 62, y: 12, s: 7, dx: "8px", dy: "8px", d: 6.5 },
];

export function HeroScene() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  useMouseParallax(ref, reduce);

  return (
    // aspect-[1672/941] — banner rasm nisbatini saqlaydi: rasm hech qachon cho'zilmaydi yoki qirqilmaydi
    <div ref={ref} aria-hidden="true" className="pointer-events-none relative aspect-[1672/941] w-full overflow-hidden select-none">
      {/* 1-qatlam: rasm. Parallaksda sal siljigani uchun 4% kattaroq (chetlarda bo'sh joy ko'rinmasin). */}
      <div className="hs-layer absolute -inset-[2%]" style={{ "--depth": 5 } as Vars}>
        <img
          src="/img/hero-education-1600.webp"
          // srcSet + sizes: telefon 800px'li yengil versiyani (48 KB), kompyuter 1600px'lisini yuklaydi
          srcSet="/img/hero-education-800.webp 800w, /img/hero-education-1600.webp 1600w"
          sizes="(max-width: 640px) 100vw, 640px"
          width={W} height={H} alt=""
          // fetchPriority="high" — bu sahifaning eng muhim rasmi, birinchi yuklansin
          fetchPriority="high" decoding="async"
          className="h-full w-full object-cover"
        />
        {/* Globus — alohida fonsiz rasm. Asosiy rasmdagi eski globus o'chirilgan, uning o'rnida shu turadi.
            Joyi rasm koordinatalaridan foizga o'girilgan: chap 132px, tepa 223px, eni 289px (1672×941 ichida). */}
        <span className="hs-globe-shadow absolute block rounded-[50%] bg-[#1e3a8a] blur-[3px]"
          style={{ left: "10.4%", top: "67.6%", width: "10.2%", height: "1.6%" }} />
        <img src="/img/hero-globe.webp" alt="" width={300} height={438} decoding="async"
          className="hs-globe absolute h-auto max-w-none" style={{ left: "7.9%", top: "23.7%", width: "17.3%" }} />
      </div>

      {/* 1b-qatlam: harflar. Rasm qatlami bilan bir xil o'lchamli quti (-inset-[2%]) — joylashuv mos tushadi,
          lekin chuqurligi kattaroq (9): sichqoncha harakatida harflar fondan sal oldinda turgandek siljiydi. */}
      <div className="hs-layer absolute -inset-[2%]" style={{ "--depth": 9 } as Vars}>
        {LETTERS.map((l) => (
          <img key={l.src} src={`/img/hero-letter-${l.src}.webp`} alt="" decoding="async"
            className="hs-letter absolute h-auto max-w-none drop-shadow-[0_6px_8px_rgba(30,64,175,.25)]"
            style={{ left: `${l.x}%`, top: `${l.y}%`, width: `${l.w}%`,
              "--rot-a": l.rotA, "--rot-b": l.rotB, "--lift": l.lift, "--drift": l.drift,
              "--dur": `${l.dur}s`, "--delay": `${-l.delay}s` } as Vars} />
        ))}
      </div>

      {/* 2-qatlam: bulutlar (yarim shaffof oq, rasmdagi bulutlarga qo'shilib ketadi) */}
      <div className="hs-layer absolute inset-0" style={{ "--depth": 8 } as Vars}>
        {/* Faqat pastki chetda — rasmdagi bulutlar qatorida, kitob va harflarni to'smaydi */}
        <Cloud top="91%" width="18%" dur={60} delay={-20} opacity={0.55} />
        <Cloud top="93%" width="13%" dur={80} delay={-60} opacity={0.45} />
      </div>

      {/* 3-qatlam: SVG — rasm koordinatalarida chizilgan nurlar va uchqunlar */}
      <div className="hs-layer absolute inset-0" style={{ "--depth": 12 } as Vars}>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="hs-glow">
              <stop offset="0" stopColor="#fff" />
              <stop offset=".35" stopColor="#e0f2fe" stopOpacity=".9" />
              <stop offset="1" stopColor="#93c5fd" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Yulduz uchqunlari: to'rt qirrali oq yulduzcha. transform-box — CSS aylanishi o'z markazida bo'lsin */}
          {STARS.map((s, i) => (
            <g key={i} transform={`translate(${s.x} ${s.y})`}>
              <path className="hs-twinkle" style={{ transformBox: "fill-box", transformOrigin: "center", "--dur": `${s.d}s`, "--delay": `${-s.delay}s` } as Vars}
                d="M0-34 6-6 34 0 6 6 0 34-6 6-34 0-6-6z" fill="#fff" />
            </g>
          ))}

          {/* Orbita bo'ylab aylanuvchi nur va samolyot izidagi nur.
              SMIL (<animateMotion>) — SVG'ning o'z animatsiyasi; "harakatni kamaytirish"da umuman chizilmaydi. */}
          {!reduce && (
            <>
              <circle r="16" fill="url(#hs-glow)">
                <animateMotion dur="14s" repeatCount="indefinite"
                  path="M505 470a450 190 -12 1 0 900 -190a450 190 -12 1 0 -900 190" />
              </circle>
              <circle r="12" fill="url(#hs-glow)">
                <animateMotion dur="4.5s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="linear"
                  path="M548 262C556 180 640 130 812 128" />
                <animate attributeName="opacity" dur="4.5s" repeatCount="indefinite" values="0;1;1;0" keyTimes="0;.15;.8;1" />
              </circle>
            </>
          )}
        </svg>
      </div>

      {/* 4-qatlam (eng oldingi): suzuvchi 3D sharchalar */}
      <div className="hs-layer absolute inset-0" style={{ "--depth": 18 } as Vars}>
        {PARTICLES.map((p, i) => (
          <span key={i} className="hs-particle absolute rounded-full shadow-[0_3px_8px_rgba(30,64,175,.35)]"
            style={{
              left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s,
              "--dx": p.dx, "--dy": p.dy, "--dur": `${p.d}s`, "--delay": `${-i * 1.3}s`,
              // radial-gradient: chap-yuqorida yorug' nuqta → shar hajmli ko'rinadi
              background: "radial-gradient(circle at 30% 30%, #ffffff, #93c5fd 50%, #3b82f6)",
            } as Vars} />
        ))}
      </div>
    </div>
  );
}

function Cloud({ top, width, dur, delay, opacity }: { top: string; width: string; dur: number; delay: number; opacity: number }) {
  return (
    <div className="hs-cloud absolute left-0" style={{ top, width, opacity, "--dur": `${dur}s`, "--delay": `${delay}s` } as Vars}>
      <svg viewBox="0 0 120 50" className="w-full drop-shadow-[0_6px_10px_rgba(59,130,246,.18)]">
        <path d="M24 46h76a18 18 0 0 0 0-36 26 26 0 0 0-48-4A20 20 0 0 0 24 46z" fill="#fff" />
      </svg>
    </div>
  );
}

/* ---------- Yordamchi hook'lar ---------- */

// Tizimdagi "harakatni kamaytirish" sozlamasini o'qiydi va o'zgarsa yangilanadi
function usePrefersReducedMotion() {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduce, setReduce] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setReduce(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduce;
}

// Sichqoncha qayerda ekanini -1..1 oralig'ida --px/--py CSS o'zgaruvchilariga yozadi.
// React state emas: har harakatda komponent qayta chizilmaydi (tezlik uchun).
function useMouseParallax(ref: React.RefObject<HTMLDivElement | null>, reduce: boolean) {
  useEffect(() => {
    const el = ref.current;
    // Faqat sichqonchali qurilmada va "harakatni kamaytirish" o'chiq bo'lsa
    if (!el || reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--px", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        el.style.setProperty("--py", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(frame); };
  }, [ref, reduce]);
}
