import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./http";

// QueryClient — serverdan kelgan ma'lumotlarning "ombori" (kesh).
// Butun saytda bitta bo'ladi va main.tsx'da <QueryClientProvider> orqali ulanadi.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 5 daqiqa davomida ma'lumot "yangi" hisoblanadi: shu vaqt ichida
      // sahifaga qaytsangiz, serverga qayta so'rov yuborilmaydi — keshdan olinadi.
      staleTime: 5 * 60_000,
      // Xato bo'lsa qayta urinish: faqat tarmoq/server xatolarida (0 yoki 5xx), ko'pi bilan 1 marta.
      // 401/403/404 kabi xatolarda qayta urinish foydasiz — darhol xabar ko'rsatamiz.
      retry: (failureCount, error) =>
        failureCount < 1 && error instanceof ApiError && (error.status === 0 || error.status >= 500),
      // Brauzer oynasiga qaytganda avtomatik qayta yuklamaymiz (dars o'rtasida ma'lumot almashib qolmasin).
      refetchOnWindowFocus: false,
    },
  },
});

// Kalitlar (query keys) — har bir ma'lumotning keshdagi "nomi".
// Bitta joyda saqlaymiz, shunda yozuvda xato qilib qo'yish qiyin bo'ladi.
export const queryKeys = {
  lesson: (id: string) => ["lesson", id] as const,
};
