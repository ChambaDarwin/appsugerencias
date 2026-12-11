import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { DEFAULT_AVATAR } from "../lib/defaults";
import { createPost } from "../services/posts";
import PhotoPicker, { MAX_PHOTOS } from "./PhotoPicker";




export default function Composer() {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = user!.role === "admin";

  const publish = async () => {
    if (!text.trim() && files.length === 0) return;
    setBusy(true);
    setError("");
    try {
      await createPost(user!, text.trim(), files);
      setText("");
      setFiles([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo publicar");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      style={{
        background: "#fff", borderRadius: 12, padding: 12, margin: "12px 0",
        border: isAdmin ? "2px solid #2563eb" : "1px solid #ddd",
      }}
    >
      {isAdmin && (
        <div style={{ marginBottom: 8, fontSize: 13, color: "#2563eb", fontWeight: 600 }}>
          📢 Publicarás como ADMIN · Consorcio Escalón
        </div>
      )}
      <div style={{ display: "flex", gap: 10 }}>
        <img
          src={user!.photoURL || DEFAULT_AVATAR}
          width={40}
          height={40}
          style={{ borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
        />
        <textarea
          style={{ border: "none", background: "#f0f2f5", borderRadius: 20, padding: "10px 14px", margin: 0 }}
          placeholder={
            isAdmin
              ? "Informa a la comunidad…"
              : `¿Qué quieres compartir con la comunidad, ${user!.name.split(" ")[0]}?`
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <div style={{ marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <PhotoPicker
          existing={[]}
          files={files}
          onRemoveExisting={() => {}}
          onAddFiles={(f) => setFiles((prev) => [...prev, ...f].slice(0, MAX_PHOTOS))}
          onRemoveFile={(i) => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
        />
        <button
          onClick={publish}
          disabled={busy || (!text.trim() && files.length === 0)}
          style={{ background: "#1877f2", color: "#fff", border: "none", padding: "8px 20px", fontWeight: 600 }}
        >
          {busy ? "Publicando…" : "Publicar"}
        </button>
      </div>
      {error && <p style={{ color: "crimson", margin: "8px 0 0" }}>{error}</p>}
    </section>
  );
}
