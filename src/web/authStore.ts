import { create } from "zustand";
import type { PublicUser } from "./api";
import { queryClient } from "./queryClient";

// Zustand "store" — saytning o'z holatini (state) saqlaydigan umumiy quti.
// Bu yerda: kim kirgan (user) va kirish holati (status).
// Istalgan komponent `useAuth(...)` bilan shu qutidan o'qiy oladi —
// ma'lumotni props orqali qavatma-qavat uzatish shart emas.

type AuthStatus = "loading" | "out" | "in";

interface AuthState {
  user: PublicUser | null;
  status: AuthStatus;
  // "Action"lar — holatni o'zgartiradigan funksiyalar. Holat faqat shular orqali o'zgaradi.
  signIn: (user: PublicUser) => void;
  setUser: (user: PublicUser) => void;
  signOut: () => void;
}

export const useAuth = create<AuthState>()((set) => ({
  user: null,
  status: "loading", // sayt ochilganda hali bilmaymiz: /api/me javobini kutamiz
  signIn: (user) => set({ user, status: "in" }),
  setUser: (user) => set({ user }), // masalan, dars tugaganda XP yangilanadi
  signOut: () => {
    // Xavfsizlik: chiqqanda keshdagi barcha server ma'lumotlarini o'chiramiz,
    // shunda shu kompyuterga keyin kirgan odam oldingi foydalanuvchi ma'lumotini ko'rmaydi.
    queryClient.clear();
    set({ user: null, status: "out" });
  },
}));
