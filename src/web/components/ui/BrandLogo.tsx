import { useId } from "react";

// Osson English logotipi: yashil fon ustida oq "gap pufagi" (gaplashish = til o'rganish)
// va ichida "Aa" (alifbodan boshlaymiz). To'q sariq nuqta — "yulduzcha", XP rangimiz.
// SVG — vektor rasm: har qanday o'lchamda xira bo'lmaydi va alohida fayl yuklanmaydi.
export function BrandLogo({ size = 36 }: { size?: number }) {
  // useId — har bir logotip uchun noyob id. Sahifada 2 ta logo bo'lsa ham gradientlar to'qnashmaydi.
  const g = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0 drop-shadow-sm">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14b8a6" />
          <stop offset="1" stopColor="#0b5f58" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${g})`} />
      {/* Gap pufagi: yumaloq to'rtburchak + pastki chapda "dumcha" */}
      <path d="M20 12h24a10 10 0 0 1 10 10v12a10 10 0 0 1-10 10H27l-9 8v-8.4A10 10 0 0 1 10 34V22a10 10 0 0 1 10-10z" fill="#fff" />
      <text x="32" y="35.5" textAnchor="middle" fontFamily="system-ui, Arial, sans-serif" fontSize="19" fontWeight="800" fill="#0f766e">Aa</text>
      <circle cx="51" cy="13" r="6" fill="#f59e0b" stroke="#fff" strokeWidth="2.5" />
    </svg>
  );
}
