import type { ReactNode } from "react";

/**
 * "Orqaga" / "Chiqish" tugmasi — Tailwind bilan yozilgan birinchi komponent.
 *
 * Tailwind klasslari (o'qish uchun):
 *   inline-flex items-center gap-1.5  -> ichidagi belgi va matn bir qatorda, orasida kichik bo'shliq
 *   min-h-10 px-3.5                   -> balandligi kamida 40px, chap-o'ngdan ichki bo'shliq
 *   rounded-full border border-line   -> to'liq yumaloq burchak, ingichka chegara
 *   bg-surface text-ink font-semibold -> fon va matn rangi (tailwind.css dagi loyiha ranglari)
 *   hover:border-brand hover:text-brand -> sichqoncha ustiga kelganda rang o'zgaradi
 *   focus-visible:outline-*           -> klaviatura bilan tanlanganda aniq ko'rinadi (qulaylik)
 */
const base =
  "inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-full border border-line bg-surface " +
  "text-ink font-semibold no-underline cursor-pointer transition-colors " +
  "hover:border-brand hover:text-brand " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

type Props = {
  children: ReactNode;
  /** Havola bo'lsa (masalan "#/"), <a> chiqadi. */
  href?: string;
  /** Bosilganda bajariladigan funksiya bo'lsa, <button> chiqadi. */
  onClick?: () => void;
  label?: string;
  className?: string;
};

export function BackButton({ children, href, onClick, label, className = "" }: Props) {
  const cls = `${base} ${className}`;
  if (href) {
    return <a className={cls} href={href} aria-label={label}>{children}</a>;
  }
  // type="button": forma ichida tasodifan "yuborish" bo'lib qolmasligi uchun.
  return <button type="button" className={cls} onClick={onClick} aria-label={label}>{children}</button>;
}
