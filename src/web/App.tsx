import { useCallback, useEffect, useState } from "react";
import { ApiError, api, errorText, type UnitSummary } from "./api";
import { useAuth } from "./authStore";
import { CoursePath } from "./components/CoursePath";
import { LessonPlayer } from "./components/LessonPlayer";
import { Profile } from "./components/Profile";
import { HomeworkView } from "./components/HomeworkView";
import { AuthScreen } from "./components/AuthScreen";
import { GameView } from "./components/GameView";
import { Alphabet } from "./components/Alphabet";
import { BackButton } from "./components/ui/BackButton";
import { BrandLogo } from "./components/ui/BrandLogo";

type Route =
  | { name: "home" }
  | { name: "unit"; id: string } // bo'lim sahifasi: #/unit/u1
  | { name: "lesson"; id: string }
  | { name: "homework"; id: string }
  | { name: "profile" }
  | { name: "alphabet" }
  | { name: "game" } // "Tushadigan so'zlar" o'yini: #/game
  | { name: "login"; error: string | null };

function parseHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, "");
  const m = /^lesson\/([a-z0-9]{1,10})$/.exec(h);
  if (m) return { name: "lesson", id: m[1] };
  const un = /^unit\/([a-z0-9]{1,10})$/.exec(h); // faqat kichik harf va raqam — xavfsiz
  if (un) return { name: "unit", id: un[1] };
  const hw = /^homework\/([a-z0-9]{1,10})$/.exec(h);
  if (hw) return { name: "homework", id: hw[1] };
  if (h === "profile") return { name: "profile" };
  if (h === "alphabet") return { name: "alphabet" };
  if (h === "game") return { name: "game" };
  const lg = /^login(?:\?error=([a-z_]{1,30}))?$/.exec(h);
  if (lg) return { name: "login", error: lg[1] ?? null };
  return { name: "home" };
}

export function navigate(path: string) {
  window.location.hash = `#/${path}`;
}

export function App() {
  const [route, setRoute] = useState<Route>(parseHash);
  const [units, setUnits] = useState<UnitSummary[] | null>(null);
  // Foydalanuvchi va kirish holati endi Zustand store'da (authStore.ts).
  // useAuth((s) => s.user) — store'dan faqat kerakli bo'lakni olamiz ("selector").
  // Shu bo'lak o'zgarsa, komponent qayta chiziladi; boshqa bo'laklar o'zgarsa — yo'q.
  const user = useAuth((s) => s.user);
  const auth = useAuth((s) => s.status);
  const { signIn, setUser, signOut } = useAuth.getState(); // action'lar o'zgarmaydi, shuning uchun to'g'ridan-to'g'ri olamiz
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await api.course();
      setUnits(data.units);
      if (data.user) setUser(data.user);
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    api.me()
      .then((r) => signIn(r.user))
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401)) setError(errorText(e));
        signOut();
      });
  }, []);

  useEffect(() => {
    if (auth === "in" && (route.name === "home" || route.name === "unit")) refresh();
  }, [auth, route, refresh]);

  if (auth === "loading") return <p className="muted center">Yuklanmoqda...</p>;

  if (auth === "out") {
    return (
      <AuthScreen
        oauthError={route.name === "login" ? route.error : null}
        onSignedIn={(u) => { signIn(u); navigate(""); }}
      />
    );
  }

  if (route.name === "login") {
    navigate("");
    return null;
  }

  const logout = async () => {
    await api.logout().catch(() => undefined);
    setUnits(null);
    signOut();
    navigate("");
  };

  if (route.name === "lesson") {
    return (
      <LessonPlayer
        key={route.id}
        lessonId={route.id}
        onExit={() => navigate("")}
        onUserUpdate={setUser}
      />
    );
  }

  if (route.name === "homework") {
    return <HomeworkView key={route.id} lessonId={route.id} onExit={() => navigate("")} onUserUpdate={setUser} />;
  }

  if (route.name === "game") return <GameView />;

  return (
    <div className="app">
      <header className="topbar">
        {/* whitespace-nowrap — nom hech qachon ikki qatorga bo'linmaydi */}
        <a className="brand whitespace-nowrap text-lg tracking-tight" href="#/" aria-label="Osson English — bosh sahifa">
          <BrandLogo size={38} />
          <span><span className="font-extrabold text-ink">Osson</span> <span className="font-semibold text-brand">English</span></span>
        </a>
        <div className="stats" aria-label="Statistika">
          <span className="stat whitespace-nowrap" title="Kunlik seriya">
            <FlameIcon /> {user?.streak ?? 0}
          </span>
          <span className="stat whitespace-nowrap" title="Tajriba ballari">
            <StarIcon /> {user?.xp ?? 0} XP
          </span>
          <a className="stat stat-link" href="#/profile" aria-label="Profil">
            <UserIcon />
          </a>
        </div>
      </header>

      <main className="content">
        {error && (
          <div className="alert" role="alert">
            {error} <button className="link" onClick={refresh}>Qayta urinish</button>
          </div>
        )}
        {route.name === "alphabet" ? (
          <section className="card">
            <BackButton href="#/" className="mb-2">&larr; Orqaga</BackButton>
            <p className="eyebrow">Alifbo</p>
            <h1>Ingliz alifbosi: 26 harf</h1>
            <Alphabet />
            <p><a href="#/">&larr; Darslarga qaytish</a></p>
          </section>
        ) : route.name === "profile" ? (
          <Profile user={user} onUserUpdate={setUser} onLogout={logout} />
        ) : units ? (
          <CoursePath units={units} userName={user?.name ?? ""} unitId={route.name === "unit" ? route.id : undefined} />
        ) : (
          !error && <p className="muted center">Yuklanmoqda...</p>
        )}
      </main>
    </div>
  );
}

function FlameIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="4" fill="currentColor" />
      <path fill="currentColor" d="M4 21a8 8 0 0 1 16 0z" />
    </svg>
  );
}
