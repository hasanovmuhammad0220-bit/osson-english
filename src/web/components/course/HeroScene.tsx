import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import "./hero-scene.css";

/* HeroScene — bosh sahifadagi ko'k kartochka (CourseHero) orqasidagi dekorativ 3D-uslub animatsiya.
   - Hamma narsa SVG + CSS: qo'shimcha kutubxona yo'q (Three.js ~600 KB bo'lardi, bu yerda ~5 KB).
   - "3D" ko'rinish radial gradient (yorug'lik), soya va qatlamlar (parallaks) orqali beriladi.
   - aria-hidden: ekran o'quvchi dasturlar bu bezakni o'qimaydi.
   - pointer-events-none: tugmalarni bosishga xalaqit bermaydi. */

// CSS o'zgaruvchilarini (--dur, --delay ...) style'ga TypeScript xatosiz berish uchun yordamchi tur
type Vars = CSSProperties & Record<`--${string}`, string | number>;

export function HeroScene() {
  const ref = useRef<HTMLDivElement>(null);
  useMouseParallax(ref);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
      {/* ---- Telefon: kichik sahna, pastki o'ng burchakda (tugmalar yonidagi bo'sh joy) ---- */}
      <div className="absolute right-3 bottom-3 h-16 w-32 sm:hidden">
        <Particle x="8%" y="20%" size={7} dx="6px" dy="-8px" dur={6} />
        <Particle x="40%" y="80%" size={5} dx="-5px" dy="-6px" dur={7} delay={1} />
        <Bubble x="0%" y="5%" text="Hello" dur={5} small />
        <Float x="58%" y="-6%" dur={7} lift={-6}><Globe size={62} /></Float>
      </div>

      {/* ---- Kompyuter/planshet: o'ng tomondagi to'liq sahna. Matnlar chap 58% da, bu yerga kirmaydi ---- */}
      <div className="absolute inset-y-0 right-0 hidden w-[42%] sm:block">
        {/* Orqa qatlam (chuqurlik 6): bulutlar va zarrachalar — sichqonchaga eng kam javob beradi */}
        <Layer depth={6}>
          <Cloud y="6%" width={110} dur={46} delay={-10} opacity={0.55} />
          <Cloud y="62%" width={80} dur={58} delay={-35} opacity={0.35} />
          <Particle x="12%" y="20%" size={10} dx="10px" dy="-14px" dur={8} />
          <Particle x="86%" y="14%" size={7} dx="-8px" dy="10px" dur={9} delay={2} />
          <Particle x="92%" y="70%" size={12} dx="-12px" dy="-8px" dur={10} delay={1} />
          <Particle x="30%" y="88%" size={6} dx="8px" dy="-10px" dur={7} delay={3} />
          <Particle x="62%" y="6%" size={5} dx="6px" dy="8px" dur={6} delay={1.5} />
        </Layer>

        {/* Qog'oz samolyot — sahna tepasida uchadi */}
        <Layer depth={10}>
          <div className="absolute inset-x-0 top-[3%] h-10">
            <div className="hs-plane absolute left-0 top-0"><PaperPlane /></div>
          </div>
        </Layer>

        {/* O'rta qatlam (chuqurlik 14): globus va kitoblar */}
        <Layer depth={14}>
          <Float x="26%" y="20%" dur={7} lift={-12}><Globe size={150} /></Float>
          <Float x="4%" y="62%" dur={5.5} delay={0.8} lift={-8} rotA="-3deg" rotB="2deg"><Books /></Float>
        </Layer>

        {/* Old qatlam (chuqurlik 22): harflar va gap pufaklari — sichqonchaga eng ko'p javob beradi */}
        <Layer depth={22}>
          <Float x="78%" y="18%" dur={6} delay={0.3} lift={-14} rotA="-8deg" rotB="6deg"><LetterTile ch="A" from="#ffffff" to="#bae6fd" ink="#1d4ed8" /></Float>
          <Float x="8%" y="30%" dur={7.5} delay={1.2} lift={-10} rotA="6deg" rotB="-5deg"><LetterTile ch="B" from="#ffffff" to="#ddd6fe" ink="#6d28d9" size={38} /></Float>
          <Float x="80%" y="66%" dur={6.5} delay={2} lift={-12} rotA="-4deg" rotB="8deg"><LetterTile ch="C" from="#ffffff" to="#bfdbfe" ink="#2563eb" size={42} /></Float>
          <Bubble x="6%" y="10%" text="Hello" dur={5} />
          <Bubble x="40%" y="2%" text="Learn English" dur={6.5} delay={1} />
          <Bubble x="44%" y="80%" text="Practice" dur={5.8} delay={2.2} />
        </Layer>
      </div>
    </div>
  );
}

/* ---------- Sichqoncha parallaksi ---------- */
// Sichqoncha ekranning qayerida ekanini -1..1 oralig'ida hisoblab, --px/--py CSS o'zgaruvchilariga yozamiz.
// React state ishlatilmaydi: har harakatda komponent qayta chizilmaydi (tezlik uchun).
function useMouseParallax(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Faqat sichqonchali qurilmalarda va "harakatni kamaytirish" o'chiq bo'lsa
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;

    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      // requestAnimationFrame — yangilanishni brauzerning keyingi kadriga moslaymiz (sekundiga ~60 marta)
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--px", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        el.style.setProperty("--py", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    // Tozalash: komponent sahifadan ketganda tinglovchini olib tashlaymiz (xotira oqishining oldini olish)
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(frame); };
  }, [ref]);
}

/* ---------- Kichik qurilish bloklari ---------- */

function Layer({ depth, children }: { depth: number; children: ReactNode }) {
  return <div className="hs-layer absolute inset-0" style={{ "--depth": depth } as Vars}>{children}</div>;
}

// Float — ichidagi narsani o'z ritmida suzdiradi. x/y — sahnadagi joyi (foizda).
function Float({ x, y, dur, delay = 0, lift = -10, rotA = "0deg", rotB = "0deg", children }: {
  x: string; y: string; dur: number; delay?: number; lift?: number; rotA?: string; rotB?: string; children: ReactNode;
}) {
  const style: Vars = { left: x, top: y, "--dur": `${dur}s`, "--delay": `${-delay}s`, "--lift": `${lift}px`, "--rot-a": rotA, "--rot-b": rotB };
  return <div className="hs-float absolute" style={style}>{children}</div>;
}

function Particle({ x, y, size, dx, dy, dur, delay = 0 }: { x: string; y: string; size: number; dx: string; dy: string; dur: number; delay?: number }) {
  const style: Vars = { left: x, top: y, width: size, height: size, "--dx": dx, "--dy": dy, "--dur": `${dur}s`, "--delay": `${-delay}s`,
    // radial-gradient: chap-yuqorida yorug' nuqta → shar hajmli (3D) ko'rinadi
    background: "radial-gradient(circle at 30% 30%, #ffffff, #bae6fd 45%, #a5b4fc)" };
  return <span className="hs-particle absolute rounded-full shadow-[0_2px_6px_rgba(30,64,175,.35)]" style={style} />;
}

function Bubble({ x, y, text, dur, delay = 0, small = false }: { x: string; y: string; text: string; dur: number; delay?: number; small?: boolean }) {
  return (
    <Float x={x} y={y} dur={dur} delay={delay} lift={-7}>
      <span className={`relative block rounded-2xl bg-white/95 font-extrabold whitespace-nowrap text-[#1e40af] shadow-[0_6px_16px_rgba(15,23,42,.25)] ${small ? "px-2 py-0.5 text-[11px]" : "px-3 py-1.5 text-sm"}`}>
        {text}
        {/* Pufakning "dumchasi" — burilgan kichik kvadrat */}
        <span className="absolute -bottom-1 left-3 size-2.5 rotate-45 bg-white/95" />
      </span>
    </Float>
  );
}

function LetterTile({ ch, from, to, ink, size = 46 }: { ch: string; from: string; to: string; ink: string; size?: number }) {
  return (
    <span className="flex items-center justify-center rounded-xl font-black shadow-[0_8px_18px_rgba(15,23,42,.3),inset_0_-4px_0_rgba(0,0,0,.08)]"
      style={{ width: size, height: size, fontSize: size * 0.55, color: ink, background: `linear-gradient(145deg, ${from}, ${to})` }}>
      {ch}
    </span>
  );
}

function Cloud({ y, width, dur, delay, opacity }: { y: string; width: number; dur: number; delay: number; opacity: number }) {
  return (
    <div className="hs-cloud absolute left-0" style={{ top: y, opacity, "--dur": `${dur}s`, "--delay": `${delay}s` } as Vars}>
      <svg width={width} viewBox="0 0 120 50">
        <path d="M24 46h76a18 18 0 0 0 0-36 26 26 0 0 0-48-4A20 20 0 0 0 24 46z" fill="#fff" />
      </svg>
    </div>
  );
}

function PaperPlane() {
  return (
    <svg width="46" height="34" viewBox="0 0 46 34" className="drop-shadow-[0_4px_6px_rgba(15,23,42,.3)]">
      <path d="M2 16 44 2 30 32 22 20z" fill="#ffffff" />
      <path d="M22 20 44 2 16 18z" fill="#dbeafe" />
      <path d="M22 20l-2 10 6-6z" fill="#c4b5fd" />
    </svg>
  );
}

function Books() {
  return (
    <svg width="96" height="78" viewBox="0 0 96 78" className="drop-shadow-[0_10px_12px_rgba(15,23,42,.3)]">
      {/* Pastki kitob */}
      <rect x="6" y="54" width="84" height="18" rx="4" fill="#a5b4fc" />
      <rect x="10" y="57" width="74" height="12" rx="2" fill="#f8fafc" />
      <rect x="6" y="54" width="10" height="18" rx="3" fill="#818cf8" />
      {/* O'rta kitob */}
      <rect x="14" y="36" width="72" height="18" rx="4" fill="#7dd3fc" />
      <rect x="18" y="39" width="62" height="12" rx="2" fill="#ffffff" />
      <rect x="14" y="36" width="10" height="18" rx="3" fill="#38bdf8" />
      {/* Yuqori kitob (sal qiya) */}
      <g transform="rotate(-6 50 26)">
        <rect x="18" y="18" width="64" height="16" rx="4" fill="#c4b5fd" />
        <rect x="22" y="21" width="54" height="10" rx="2" fill="#ffffff" />
        <rect x="18" y="18" width="9" height="16" rx="3" fill="#a78bfa" />
      </g>
    </svg>
  );
}

function Globe({ size }: { size: number }) {
  // Qit'alar ikki marta (0 va 120px'da) chizilgan: biri chiqib ketganda ikkinchisi kiradi — uzluksiz aylanish.
  const land = (
    <>
      <path d="M8 30c8-10 22-12 30-4 6 6 2 14-6 16-8 2-10 10-18 10S0 40 8 30z" />
      <path d="M50 18c10-4 22 0 24 8s-8 10-14 8-16-12-10-16z" />
      <path d="M58 52c8-4 20 2 18 12s-14 14-20 8-6-16 2-20z" />
      <path d="M92 34c6-6 18-4 20 4s-6 14-14 12-12-10-6-16z" />
      <path d="M24 70c6-2 12 2 10 8s-10 4-12 0 0-6 2-8z" />
    </>
  );
  // useId — har globus uchun noyob id (sahifada 2 ta globus bor: telefon va kompyuter varianti)
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 100 115" className="drop-shadow-[0_14px_18px_rgba(15,23,42,.35)]">
      <defs>
        <clipPath id={`hs-globe-clip-${id}`}><circle cx="50" cy="50" r="44" /></clipPath>
        {/* Okean: yorug'lik chap-yuqoridan */}
        <radialGradient id={`hs-ocean-${id}`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#e0f2fe" />
          <stop offset=".5" stopColor="#7dd3fc" />
          <stop offset="1" stopColor="#3b82f6" />
        </radialGradient>
        {/* Soya: o'ng-pastki tomon qorong'iroq → sharsimon hajm */}
        <radialGradient id={`hs-shade-${id}`} cx="35%" cy="30%" r="80%">
          <stop offset=".55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#1e3a8a" stopOpacity=".45" />
        </radialGradient>
      </defs>
      {/* Tagidagi soya va tayanch */}
      <ellipse cx="50" cy="109" rx="26" ry="4" fill="#0f172a" opacity=".25" />
      <path d="M38 104h24l-4-8H42z" fill="#e0e7ff" />
      <rect x="47" y="93" width="6" height="6" fill="#c7d2fe" />
      <circle cx="50" cy="50" r="44" fill={`url(#hs-ocean-${id})`} />
      <g clipPath={`url(#hs-globe-clip-${id})`}>
        <g className="hs-globe-land" fill="#ffffff" opacity=".92">
          <g transform="translate(-10 0)">{land}</g>
          <g transform="translate(110 0)">{land}</g>
        </g>
      </g>
      <circle cx="50" cy="50" r="44" fill={`url(#hs-shade-${id})`} />
      {/* Yaltirash (highlight) */}
      <ellipse cx="34" cy="28" rx="12" ry="7" fill="#fff" opacity=".55" transform="rotate(-30 34 28)" />
      {/* Meridian halqasi (lavanda) */}
      <path d="M50 2a48 48 0 0 1 0 96" fill="none" stroke="#c4b5fd" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
