/**
 * Unity o'yinini (Web build) sahifaga ulash.
 * Unity build'i 4 ta fayl beradi: loader (yuklovchi), framework, data va wasm. Ular public/game/Build ichida turadi.
 */
export interface GameWord {
  en: string;
  uz: string;
  /** 3D rasm fayli nomi (kengaytmasiz), masalan "open_book". Bo'sh bo'lsa o'yin buyum ustiga o'zbekcha yozuvni ko'rsatadi. */
  image: string;
}

export interface UnityInstance {
  SendMessage: (object: string, method: string, value: string) => void;
  Quit: () => Promise<void>;
}

type CreateUnity = (canvas: HTMLCanvasElement, config: Record<string, unknown>, onProgress: (p: number) => void) => Promise<UnityInstance>;

declare global {
  interface Window { createUnityInstance?: CreateUnity }
}

const BUILD = "/game/Build/game";

/** Loader skriptini bir marta yuklaydi. Fayl bo'lmasa yoki buzuq bo'lsa xato beradi. */
function loadLoader(): Promise<CreateUnity> {
  if (window.createUnityInstance) return Promise.resolve(window.createUnityInstance);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `${BUILD}.loader.js`;
    const fail = () => { s.remove(); reject(new Error("game_not_loaded")); };
    s.onerror = fail;
    s.onload = () => (window.createUnityInstance ? resolve(window.createUnityInstance) : fail());
    document.head.appendChild(s);
  });
}

/** O'yinni ishga tushiradi va so'zlarni unga beradi: Unity'dagi "Game" obyektining LoadWords(json) metodi oladi. */
export async function startGame(canvas: HTMLCanvasElement, words: GameWord[], onProgress: (p: number) => void): Promise<UnityInstance> {
  const create = await loadLoader();
  const unity = await create(canvas, {
    dataUrl: `${BUILD}.data`,
    frameworkUrl: `${BUILD}.framework.js`,
    codeUrl: `${BUILD}.wasm`,
    companyName: "Osson English",
    productName: "Tushadigan so'zlar",
    productVersion: "1.0",
  }, onProgress);
  unity.SendMessage("Game", "LoadWords", JSON.stringify({ words }));
  return unity;
}
