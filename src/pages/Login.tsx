import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

function GoogleLogo() {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function Login() {
  const { login } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const enter = async () => {
    setBusy(true);
    setError("");
    try {
      await login();
    } catch {
      setError("No se pudo iniciar sesión. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

    return (
    <div className="lg-page">
      <main className="lg-content">
        <h2 className="lg-brand">Consorcio Constru Escalón</h2>

        <h1 className="lg-title">¡Tu voz cuenta!</h1>
        <p className="lg-lead">
          Comparte tus sugerencias, quejas y opiniones. Comenta y reacciona a las publicaciones de
          la comunidad.
        </p>
        <p className="lg-text">
          Para participar, presiona «<strong>Continuar con Google</strong>» e inicia sesión.
        </p>
        <p className="lg-text">
          Reconoce los comunicados oficiales mediante la insignia <strong>ADMIN</strong>.
        </p>
        <p className="lg-text">
          <strong>Importante:</strong> Las publicaciones se eliminan automáticamente después de{" "}
          <strong>24 horas</strong>. ¡Participa con respeto!
        </p>

        <div className="lg-actions">
                   <button className="lg-google" onClick={enter} disabled={busy}>
            <span className="lg-g">
              <GoogleLogo />
            </span>
            <span>{busy ? "Conectando…" : "Continuar con Google"}</span>
            <span className="lg-arrow" aria-hidden="true">→</span>
          </button>
          {error && <p className="lg-error">{error}</p>}
        </div>
      </main>
    </div>
  );
}
