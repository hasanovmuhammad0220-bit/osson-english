/**
 * Axios: server (API) bilan gaplashadigan yagona joy.
 * Saytning hamma so'rovlari shu "http" orqali o'tadi, shuning uchun sozlamalar bir joyda turadi.
 */
import axios, { AxiosError } from "axios";

/** Serverdan kelgan xato: holat kodi (401, 503...), qisqa kod ("vip_required") va sabab. */
export class ApiError extends Error {
  constructor(public status: number, public code: string, public detail?: string) {
    super(code);
  }
}

export const http = axios.create({
  // Har bir so'rov manzili oldiga "/api" qo'shiladi: http.get("/me") -> /api/me
  baseURL: "/api",
  // Javob 20 soniyada kelmasa, so'rov to'xtatiladi (sahifa abadiy "yuklanmoqda" bo'lib qolmasin).
  timeout: 20_000,
  // Kirish cookie'si faqat o'z saytimizga yuboriladi (boshqa saytlarga emas).
  withCredentials: false,
  headers: { Accept: "application/json" },
});

/**
 * Interceptor ("ushlab qoluvchi"): har bir javob komponentga yetib borishidan oldin shu yerdan o'tadi.
 * Xato bo'lsa, uni bitta tushunarli ApiError ko'rinishiga keltiramiz.
 */
http.interceptors.response.use(
  (res) => res,
  (err: AxiosError<{ error?: string; upstream?: unknown }>) => {
    if (err.response) {
      // Server javob berdi, lekin xato bilan (4xx/5xx).
      const data = err.response.data ?? {};
      throw new ApiError(
        err.response.status,
        data.error ?? "unknown",
        data.upstream != null ? String(data.upstream) : undefined,
      );
    }
    // Server umuman javob bermadi: internet yo'q yoki vaqt tugadi.
    throw new ApiError(0, err.code === "ECONNABORTED" ? "timeout" : "network");
  },
);
