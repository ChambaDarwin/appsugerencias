import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { DEFAULT_AVATAR } from "../lib/defaults";
import { timeAgo } from "../lib/time";
import { subscribeComments } from "../services/comments";
import { deletePostCascade, updatePost } from "../services/posts";
import type { Comment, Post, PostImage } from "../types";
import Comments from "./Comments";
import PhotoPicker, { MAX_PHOTOS } from "./PhotoPicker";
import PostImages from "./PostImages";
import ReactionBar from "./ReactionBar";

const TEXT_LIMIT = 220;

export default function PostCard({ post }: { post: Post }) {
  const { user } = useAuth();
  const mine = post.authorId === user!.uid;

  const [comments, setComments] = useState<Comment[]>([]);
  const [showComments, setShowComments] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Edición
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(post.body);
  const [keep, setKeep] = useState<PostImage[]>(post.images ?? []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => subscribeComments(post.id, setComments), [post.id]);

  // Al tocar una notificación se abre el post (y sus comentarios si corresponde)
  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<{ postId: string; comments: boolean }>).detail;
      if (d.postId === post.id && d.comments) setShowComments(true);
    };
    window.addEventListener("escalon:open-post", onOpen);
    return () => window.removeEventListener("escalon:open-post", onOpen);
  }, [post.id]);

  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const hoursLeft = Math.max(0, Math.round((post.expiresAt.toMillis() - Date.now()) / 36e5));
  const isLong = post.body.length > TEXT_LIMIT;
  const shownText = expanded || !isLong ? post.body : post.body.slice(0, TEXT_LIMIT).trimEnd() + "… ";

  const startEdit = () => {
    setMenuOpen(false);
    setText(post.body);
    setKeep(post.images ?? []);
    setNewFiles([]);
    setError("");
    setEditing(true);
  };

  const save = async () => {
    if (!text.trim() && keep.length + newFiles.length === 0) return;
    setBusy(true);
    setError("");
    try {
      await updatePost(post, text.trim(), keep, newFiles);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setMenuOpen(false);
    if (confirm("¿Eliminar esta publicación? También se eliminarán sus comentarios, reacciones y fotos.")) {
      await deletePostCascade(post);
    }
  };

  return (
    <article
      id={`post-${post.id}`}
      style={{
        background: "#fff", borderRadius: 12, margin: "16px 0", overflow: "hidden",
        border: post.isAdmin ? "2px solid #2563eb" : "1px solid #ddd",
      }}
    >
      {/* Encabezado */}
      <header
        style={{
          display: "flex", alignItems: "center", gap: 10, padding: "12px 12px 0",
        }}
      >
        <img
          src={post.authorPhoto || DEFAULT_AVATAR}
          width={42}
          height={42}
          style={{ borderRadius: "50%", objectFit: "cover" }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div>
            <strong>{post.authorName}</strong>{" "}
            {post.isAdmin && (
              <span style={{ background: "#2563eb", color: "#fff", fontSize: 11, padding: "1px 6px", borderRadius: 4 }}>
                ✔ ADMIN · Consorcio Escalón
              </span>
            )}
          </div>
          <div style={{ fontSize: 13, color: "#65676b" }} title="Esta publicación desaparecerá automáticamente">
            {timeAgo(post.createdAt.toMillis())} · ⏳ {hoursLeft} h
            {post.edited && " · Editado"}
          </div>
        </div>

        {mine && !editing && (
          <div ref={menuRef} style={{ position: "relative" }}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              style={{ border: "none", background: "transparent", fontSize: 24, padding: "0 10px", margin: 0, color: "#65676b" }}
              aria-label="Opciones"
            >
              ⋯
            </button>
            {menuOpen && (
              <div
                style={{
                  position: "absolute", right: 0, top: "100%", background: "#fff", borderRadius: 8,
                  boxShadow: "0 2px 12px rgba(0,0,0,.25)", minWidth: 150, zIndex: 20, overflow: "hidden",
                }}
              >
                <button onClick={startEdit} style={menuItem}>✏️ Editar</button>
                <button onClick={remove} style={menuItem}>🗑️ Eliminar</button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Contenido */}
      <div style={{ padding: "10px 12px 0" }}>
        {editing ? (
          <>
            <textarea value={text} onChange={(e) => setText(e.target.value)} />
            <PhotoPicker
              existing={keep}
              files={newFiles}
              onRemoveExisting={(path) => setKeep((k) => k.filter((i) => i.path !== path))}
              onAddFiles={(f) => setNewFiles((prev) => [...prev, ...f].slice(0, MAX_PHOTOS - keep.length))}
              onRemoveFile={(i) => setNewFiles((prev) => prev.filter((_, idx) => idx !== i))}
            />
            <div style={{ marginTop: 8 }}>
              <button
                onClick={save}
                disabled={busy}
                style={{ background: "#1877f2", color: "#fff", border: "none" }}
              >
                {busy ? "Guardando…" : "Guardar"}
              </button>
              <button onClick={() => setEditing(false)} disabled={busy}>Cancelar</button>
            </div>
            {error && <p style={{ color: "crimson" }}>{error}</p>}
          </>
        ) : (
          <>
            {post.title && <strong style={{ display: "block", marginBottom: 4 }}>{post.title}</strong>}
            {post.body && (
              <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                {shownText}
                {isLong && !expanded && (
                  <a href="#" onClick={(e) => { e.preventDefault(); setExpanded(true); }} style={{ color: "#65676b" }}>
                    más
                  </a>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Fotos a todo el ancho */}
      {!editing && <PostImages images={post.images ?? []} />}

      {/* Me gusta / comentar */}
      <div style={{ padding: "0 12px 10px" }}>
        <ReactionBar
          post={post}
          commentCount={comments.length}
          commentsOpen={showComments}
          onToggleComments={() => setShowComments((s) => !s)}
        />
        {showComments && <Comments post={post} items={comments} />}
      </div>
    </article>
  );
}

const menuItem = {
  display: "block", width: "100%", textAlign: "left", border: "none", borderRadius: 0,
  background: "transparent", padding: "10px 14px", margin: 0, cursor: "pointer",
} as const;
