import { useRef, useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { DEFAULT_AVATAR } from "../lib/defaults";
import { uploadAvatar } from "../services/avatar";
import "./Profile.css";

export default function Profile() {
  const { user, logout } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const isAdmin = user!.role === "admin";

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    setDone(false);
    try {
      await uploadAvatar(user!.uid, file);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir la imagen");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pf-page">
      <div className="pf-top">
        <Link to="/">← Volver al foro</Link>
      </div>

      <div className="pf-card">
        <div>
          <div className="pf-avatar-wrap">
            <img className="pf-avatar" src={user!.photoURL || DEFAULT_AVATAR} alt="Foto de perfil" />
            {busy && (
              <div className="pf-spinner-overlay">
                <div className="app-spinner" />
              </div>
            )}
            <button
              className="pf-camera"
              title="Cambiar foto"
              aria-label="Cambiar foto de perfil"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
            >
              📷
            </button>
            <input ref={inputRef} type="file" accept="image/*" hidden onChange={onFile} />
          </div>

          <h2 className="pf-name">{user!.name}</h2>
          <span className={`pf-role ${isAdmin ? "admin" : ""}`}>
            {isAdmin ? "✔ ADMIN · Consorcio Escalón" : "Vecino de la comunidad"}
          </span>

          <p className="pf-hint">Toca el icono de la cámara para cambiar tu foto.</p>
          {done && <p className="pf-msg ok">✔ Foto actualizada</p>}
          {error && <p className="pf-msg err">{error}</p>}

          <div className="pf-info">
            <div className="pf-row">
              <span>Correo</span>
              <span>{user!.email}</span>
            </div>
            <div className="pf-row">
              <span>Tipo de cuenta</span>
              <span>{isAdmin ? "Administrador" : "Comunidad"}</span>
            </div>
          </div>

          <div className="pf-actions">
            <Link to="/" className="pf-primary">Ir al foro</Link>
            <button className="pf-logout" onClick={logout}>Cerrar sesión</button>
          </div>
        </div>
      </div>
    </div>
  );
}
