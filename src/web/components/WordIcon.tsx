import { ICONS_3D } from "../icons3d";

/** So'z rasmi: 3D rasm (Fluent Emoji 3D), topilmasa emoji. */
export function WordIcon({ icon, size = "md" }: { icon?: string; size?: "md" | "lg" | "xl" }) {
  if (!icon) return <span className={`word-icon ${size} empty`} aria-hidden="true" />;
  const src = icon.startsWith("/") ? icon : ICONS_3D[icon] ? `/img/3d/${ICONS_3D[icon]}.webp` : null;
  if (src) {
    return <img className={`word-icon ${size} img3d`} src={src} alt="" width={160} height={160} loading="lazy" decoding="async" />;
  }
  return <span className={`word-icon ${size} emoji`} aria-hidden="true">{icon}</span>;
}
