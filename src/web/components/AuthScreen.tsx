import { useEffect, useId, useState } from "react";
import { api, errorText, oauthErrorText, type Providers, type PublicUser } from "../api";

const MIN = 8;

/** Kirish va ro'yxatdan o'tish: email + parol, yoki Google / Apple ID. */
export function AuthScreen({ onSignedIn, oauthError }: { onSignedIn: (u: PublicUser) => void; oauthError: string | null }) {
  const [mode, setMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(oauthError ? oauthErrorText(oauthError) : null);
  const [providers, setProviders] = useState<Providers | null>(null);
  const ids = useId();

  useEffect(() => {
    api.providers().then(setProviders).catch(() => setProviders({ google: false, apple: false, password: false }));
  }, []);

  const length = [...password].length;
  const tooShort = mode === "register" && length < MIN;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (tooShort) {
      setError("Parol kamida 8 ta belgidan iborat bo'lishi kerak.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = mode === "register" ? await api.register(email, password, name) : await api.login(email, password);
      onSignedIn(res.user);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-brand">
        <span className="brand-mark" aria-hidden="true">O</span>
        <strong>Osson English</strong>
      </div>
      <p className="auth-lead">Ingliz tilini noldan, o'zbek tilida. Natijalaringiz akkauntingizda saqlanadi.</p>

      <section className="card auth-card">
        {!providers && <p className="muted center">Yuklanmoqda...</p>}
        {providers && (
          <>
            <ProviderButton provider="google" enabled={providers.google} label="Google (Gmail) bilan kirish" />
            {providers.apple && <ProviderButton provider="apple" enabled label="Apple ID bilan kirish" />}
            {!providers.google && (
              <p className="muted small center">Google bilan kirish hali sozlanmagan. Tez orada ishga tushadi.</p>
            )}
            {error && !providers.password && <div className="alert" role="alert">{error}</div>}
          </>
        )}
        {providers?.password && (<>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mode === "register"} className={mode === "register" ? "active" : ""}
            onClick={() => { setMode("register"); setError(null); }}>Ro'yxatdan o'tish</button>
          <button role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""}
            onClick={() => { setMode("login"); setError(null); }}>Kirish</button>
        </div>

        <div className="divider"><span>yoki email bilan</span></div>

        <form className="form" onSubmit={submit} noValidate>
          {mode === "register" && (
            <>
              <label htmlFor={`${ids}-name`}>Ismingiz (ixtiyoriy)</label>
              <input id={`${ids}-name`} value={name} maxLength={30} autoComplete="given-name"
                onChange={(e) => setName(e.target.value)} placeholder="Masalan, Aziz" />
            </>
          )}

          <label htmlFor={`${ids}-email`}>Email</label>
          <input id={`${ids}-email`} type="email" inputMode="email" autoComplete="email" required
            value={email} maxLength={254} onChange={(e) => setEmail(e.target.value)} placeholder="ism@gmail.com" />

          <label htmlFor={`${ids}-pw`}>Parol</label>
          <div className="password-field">
            <input id={`${ids}-pw`} type={show ? "text" : "password"} required minLength={MIN} maxLength={128}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }}
              aria-describedby={`${ids}-pw-hint`} />
            <button type="button" className="eye-btn" onClick={() => setShow((v) => !v)}
              aria-label={show ? "Parolni yashirish" : "Parolni ko'rsatish"} aria-pressed={show}>
              {show ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
          <p id={`${ids}-pw-hint`} className={`small ${mode === "register" && length > 0 && tooShort ? "warn" : "muted"}`}>
            {mode === "register" ? `Kamida ${MIN} ta belgi (${length}/${MIN})` : "Ko'z belgisini bosib, parolni ko'rishingiz mumkin."}
          </p>

          {error && <div className="alert" role="alert">{error}</div>}

          <button className="btn btn-primary btn-block" type="submit" disabled={busy || !email || !password}>
            {busy ? "Kuting..." : mode === "register" ? "Ro'yxatdan o'tish" : "Kirish"}
          </button>
        </form>
        </>)}
      </section>
      <p className="muted small center">Biz faqat emailingiz va natijalaringizni saqlaymiz, hech kimga bermaymiz.</p>
    </div>
  );
}

function ProviderButton({ provider, enabled, label }: { provider: "google" | "apple"; enabled: boolean; label: string }) {
  const icon = provider === "google" ? <GoogleIcon /> : <AppleIcon />;
  if (!enabled) {
    return <button type="button" className={`btn btn-block oauth-btn ${provider}`} disabled>{icon} {label}</button>;
  }
  return <a className={`btn btn-block oauth-btn ${provider}`} href={`/api/auth/${provider}/start`}>{icon} {label}</a>;
}

function EyeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 5c5 0 9 4.5 10 7-1 2.5-5 7-10 7S3 14.5 2 12c1-2.5 5-7 10-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M3.3 2 22 20.7 20.7 22l-3.4-3.4A11 11 0 0 1 12 19c-5 0-9-4.5-10-7a13 13 0 0 1 4.2-5L2 3.3zm4.4 6.3A11 11 0 0 0 4.2 12c1.1 2 4.2 5 7.8 5 1.2 0 2.3-.3 3.3-.8l-1.6-1.6A4 4 0 0 1 8.4 9.3zM12 5c5 0 9 4.5 10 7a13 13 0 0 1-3 4.1l-1.4-1.4a11 11 0 0 0 2.2-2.7C18.7 10 15.6 7 12 7c-.6 0-1.2.1-1.8.2L8.6 5.6C9.7 5.2 10.8 5 12 5z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36a12 12 0 1 1 7.9-21l5.7-5.7A20 20 0 1 0 44 24c0-1.2-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8A12 12 0 0 1 31.9 15l5.7-5.7A20 20 0 0 0 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7a4.6 4.6 0 0 0-3.6-1.9c-1.5-.2-3 .9-3.7.9-.8 0-2-.9-3.2-.9a4.8 4.8 0 0 0-4 2.5c-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8s2.1-1.2 2.9-2.4a10 10 0 0 0 1.3-2.7 4.2 4.2 0 0 1-2.3-4zM14 5.4A4.3 4.3 0 0 0 15 2.3a4.4 4.4 0 0 0-2.9 1.5 4.1 4.1 0 0 0-1 3 3.6 3.6 0 0 0 2.9-1.4z" />
    </svg>
  );
}
