import { useEffect, useRef, useState } from "react";
import { api, errorText } from "../api";
import { ApiError } from "../http";
import { ICONS_3D } from "../icons3d";
import { startGame, type UnityInstance } from "../unity";
import { BackButton } from "./ui/BackButton";

/** "Tushadigan so'zlar" o'yini sahifasi (#/game): so'zlarni serverdan oladi va Unity o'yinini ochadi. */
export function GameView() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [progress, setProgress] = useState(0); // 0..1 — o'yin qancha yuklangani
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // "Qayta urinish" bosilganda oshadi

  useEffect(() => {
    let closed = false; // sahifadan chiqib ketilsa, kech kelgan natijani e'tiborsiz qoldiramiz
    let unity: UnityInstance | undefined;
    setError(null);
    setReady(false);
    setProgress(0);

    (async () => {
      const { words } = await api.gameWords();
      if (closed || !canvas.current) return;
      // Rasmi topilmagan yangi so'z ham o'yinga kiradi (image bo'sh ketadi), shuning uchun hech narsani qo'lda qo'shish shart emas.
      const list = words.map((w) => ({ en: w.en, uz: w.uz, image: ICONS_3D[w.icon ?? ""] ?? "" }));
      unity = await startGame(canvas.current, list, (p) => { if (!closed) setProgress(p); });
      if (closed) await unity.Quit();
      else setReady(true);
    })().catch((e) => {
      if (!closed) setError(e instanceof ApiError ? errorText(e) : "O'yin yuklanmadi. Birozdan keyin qayta urinib ko'ring.");
    });

    return () => {
      closed = true;
      unity?.Quit().catch(() => undefined); // xotirani bo'shatamiz
    };
  }, [attempt]);

  const pct = Math.round(progress * 100);
  return (
    // h-dvh — telefon brauzerining paneli ochilib-yopilsa ham o'yin ekranga aniq sig'adi
    <main className="flex h-dvh flex-col overflow-hidden bg-bg">
      <div className="flex p-3"><BackButton href="#/">&larr; Chiqish</BackButton></div>
      <div className="relative min-h-0 flex-1">
        {/* key: Unity yopilgan canvas'ni qayta ishlatib bo'lmaydi, har urinishda yangisi kerak */}
        <canvas key={attempt} ref={canvas} id="unity-canvas" tabIndex={-1} aria-label="Tushadigan so'zlar o'yini"
          className="absolute inset-0 size-full touch-none outline-none" />
        {!ready && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-bg p-6 text-center">
            {error ? (
              <>
                <p role="alert" className="m-0 text-ink">{error}</p>
                <BackButton onClick={() => setAttempt((n) => n + 1)}>Qayta urinish</BackButton>
              </>
            ) : (
              <>
                <p className="m-0 font-semibold text-ink">O'yin yuklanmoqda... {pct}%</p>
                <div className="h-3 w-full max-w-xs overflow-hidden rounded-full bg-line" role="progressbar"
                  aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="O'yin yuklanishi">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
