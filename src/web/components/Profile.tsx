import { useState } from "react";
import { api, errorText, type PublicUser } from "../api";
import { BackButton } from "./ui/BackButton";

export function Profile({ user, onUserUpdate, onLogout }: {
  user: PublicUser | null;
  onUserUpdate: (u: PublicUser) => void;
  onLogout: () => void;
}) {
  const [name, setName] = useState(user?.name ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.setName(name);
      onUserUpdate(res.user);
      setMsg("Saqlandi.");
    } catch (err) {
      setMsg(errorText(err));
    }
  }

  async function remove() {
    try {
      await api.deleteMe();
      window.location.hash = "#/";
      window.location.reload();
    } catch (err) {
      setMsg(errorText(err));
    }
  }

  const methods = [user?.hasPassword && "email va parol", user?.google && "Google", user?.apple && "Apple ID"].filter(Boolean);

  return (
    <section className="card">
      <BackButton href="#/" className="mb-2">&larr; Orqaga</BackButton>
      <h1>Profil</h1>
      <dl className="account">
        <dt>Email</dt>
        <dd>{user?.email ?? "ko'rsatilmagan (Apple ID)"}</dd>
        <dt>Kirish usuli</dt>
        <dd>{methods.join(", ") || "—"}</dd>
        <dt>Tarif</dt>
        <dd>{user?.vip
          ? <><span className="vip-badge">VIP</span> {user.vipUntil ? `${new Date(user.vipUntil).toLocaleDateString("uz-UZ")} gacha` : ""}</>
          : "Bepul (ustoz bilan savol-javob VIP uchun)"}</dd>
      </dl>
      <form onSubmit={save} className="form">
        <label htmlFor="name">Ismingiz (ixtiyoriy)</label>
        <input id="name" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="Masalan, Aziz" />
        <button className="btn btn-primary" type="submit">Saqlash</button>
      </form>
      {msg && <p className="muted" role="status">{msg}</p>}

      <hr />
      <button className="btn btn-block" onClick={onLogout}>Chiqish</button>

      <hr />
      <h2>Akkauntni o'chirish</h2>
      <p className="muted">Akkaunt, barcha natijalaringiz va XP butunlay o'chiriladi. Buni qaytarib bo'lmaydi.</p>
      {confirmDelete ? (
        <div className="row">
          <button className="btn btn-danger" onClick={remove}>Ha, o'chirilsin</button>
          <button className="btn" onClick={() => setConfirmDelete(false)}>Bekor qilish</button>
        </div>
      ) : (
        <button className="btn" onClick={() => setConfirmDelete(true)}>Akkauntni o'chirish</button>
      )}
      <p><a href="#/">&larr; Darslarga qaytish</a></p>
    </section>
  );
}
