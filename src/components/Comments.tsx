import { useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { DEFAULT_AVATAR } from "../lib/defaults";
import {
  addComment, deleteCommentCascade, updateComment,
} from "../services/comments";
import type { Comment, PostRef } from "../types";

interface RowProps {
  postId: string;
  comment: Comment;
  isReply?: boolean;
  onReply?: () => void;
}

// Fila reutilizada para comentarios y respuestas
function CommentRow({ postId, comment: c, isReply, onReply }: RowProps) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(c.text);
  const mine = c.authorId === user!.uid;

  const save = async () => {
    if (!editText.trim()) return;
    await updateComment(postId, c.id, editText.trim());
    setEditing(false);
  };

  const remove = async () => {
    const msg = isReply ? "¿Eliminar esta respuesta?" : "¿Eliminar el comentario y sus respuestas?";
    if (confirm(msg)) await deleteCommentCascade(postId, c.id);
  };

  return (
    <div style={{ display: "flex", gap: 8, margin: "8px 0" }}>
      <img
        src={c.authorPhoto || DEFAULT_AVATAR}
        width={isReply ? 28 : 36}
        height={isReply ? 28 : 36}
        style={{ borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
      />
      <div style={{ flex: 1 }}>
        <div
          style={{
            display: "inline-block", padding: "6px 12px", borderRadius: 16,
            background: c.isAdmin ? "#e8f1ff" : "#f0f2f5",
            border: c.isAdmin ? "1px solid #3b82f6" : "1px solid transparent",
          }}
        >
          <strong>{c.authorName}</strong>{" "}
          {c.isAdmin && (
            <span style={{ background: "#2563eb", color: "#fff", fontSize: 11, padding: "1px 6px", borderRadius: 4 }}>
              ✔ ADMIN · Consorcio Escalón
            </span>
          )}
          {editing ? (
            <div>
              <input value={editText} onChange={(e) => setEditText(e.target.value)} />
              <button onClick={save}>Guardar</button>
              <button onClick={() => { setEditing(false); setEditText(c.text); }}>Cancelar</button>
            </div>
          ) : (
            <div>{c.text}</div>
          )}
        </div>

        {!editing && (
          <div style={{ fontSize: 13, display: "flex", gap: 12, marginLeft: 8, marginTop: 2 }}>
            {onReply && (
              <a href="#" onClick={(e) => { e.preventDefault(); onReply(); }}>Responder</a>
            )}
            {mine && (
              <>
                <a href="#" onClick={(e) => { e.preventDefault(); setEditing(true); }}>Editar</a>
                <a href="#" onClick={(e) => { e.preventDefault(); remove(); }}>Eliminar</a>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ReplyBox({ placeholder, onSend, onCancel }: {
  placeholder: string;
  onSend: (text: string) => Promise<void>;
  onCancel?: () => void;
}) {
  const [text, setText] = useState("");
  const send = async () => {
    if (!text.trim()) return;
    await onSend(text.trim());
    setText("");
  };
  return (
    <div style={{ display: "flex", gap: 8, margin: "6px 0" }}>
      <input
        style={{ flex: 1 }}
        placeholder={placeholder}
        value={text}
        autoFocus={!!onCancel}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && send()}
      />
      <button onClick={send}>Enviar</button>
      {onCancel && <button onClick={onCancel}>✕</button>}
    </div>
  );
}

export default function Comments({ post, items }: { post: PostRef; items: Comment[] }) {
  const postId = post.id;
  const { user } = useAuth();
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const { roots, repliesByParent } = useMemo(() => {
    const roots = items.filter((c) => !c.parentId);
    const map = new Map<string, Comment[]>();
    items
      .filter((c) => c.parentId)
      .forEach((r) => map.set(r.parentId!, [...(map.get(r.parentId!) ?? []), r]));
    return { roots, repliesByParent: map };
  }, [items]);

  return (
    <div style={{ marginTop: 12 }}>
      {roots.map((c) => (
        <div key={c.id}>
          <CommentRow postId={postId} comment={c} onReply={() => setReplyingTo(c.id)} />

          {/* Respuestas: un solo nivel, sangradas */}
          <div style={{ marginLeft: 44 }}>
            {(repliesByParent.get(c.id) ?? []).map((r) => (
              <CommentRow key={r.id} postId={postId} comment={r} isReply />
            ))}
            {replyingTo === c.id && (
              <ReplyBox
                placeholder={`Responder a ${c.authorName}…`}
                onCancel={() => setReplyingTo(null)}
                onSend={async (text) => {
                  await addComment(post, user!, text, c);
                  setReplyingTo(null);
                }}
              />
            )}
          </div>
        </div>
      ))}

      <ReplyBox
        placeholder="Escribe un comentario…"
        onSend={async (text) => { await addComment(post, user!, text, null); }}
      />
    </div>
  );
}
