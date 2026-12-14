import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { DEFAULT_AVATAR } from "../lib/defaults";
import { REACTION_ICON } from "../lib/reactions";
import { timeAgo } from "../lib/time";
import { useNotifications, type NotificationItem } from "../hooks/useNotifications";
import { BellIcon } from "./icons";
import "./NotificationBell.css";

function Message({ n }: { n: NotificationItem }) {
  const name = (
    <>
      <strong>{n.fromName}</strong>
      {n.fromIsAdmin && <span className="nt-admin">ADMIN</span>}
    </>
  );
  const quote = n.preview ? <div className="nt-preview">“{n.preview}”</div> : null;

  switch (n.type) {
    case "reaction":
      return <>{name} reaccionó a tu publicación</>;
    case "comment":
      return <>{name} comentó tu publicación{quote}</>;
    case "reply":
      return <>{name} respondió a tu comentario{quote}</>;
    default:
      return (
        <>
          {name} {n.fromIsAdmin ? "publicó un aviso oficial" : "hizo una publicación"}
          {quote}
        </>
      );
  }
}

function kindIcon(n: NotificationItem) {
  if (n.type === "reaction") return n.reactionType ? REACTION_ICON[n.reactionType] : "👍";
  if (n.type === "comment" || n.type === "reply") return "💬";
  return n.fromIsAdmin ? "📢" : "📝";
}

// Lleva a la publicación dentro del foro
function goToPost(n: NotificationItem) {
  window.dispatchEvent(
    new CustomEvent("escalon:open-post", {
      detail: { postId: n.postId, comments: n.type === "comment" || n.type === "reply" },
    })
  );
  window.setTimeout(() => {
    const el = document.getElementById(`post-${n.postId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("post-flash");
    window.setTimeout(() => el.classList.remove("post-flash"), 1900);
  }, 120);
}

export default function NotificationBell() {
  const { user } = useAuth();
  const { items, unreadCount, markAllSeen, permission, supported, requestPermission } =
    useNotifications(user!);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Al cerrar el panel, todo queda como visto
  const close = useCallback(() => {
    setOpen(false);
    if (unreadCount > 0) markAllSeen();
  }, [unreadCount, markAllSeen]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  return (
    <div className="nt-wrap" ref={wrapRef}>
      <button
        className={`nt-btn ${open ? "open" : ""}`}
        onClick={() => (open ? close() : setOpen(true))}
        aria-label="Notificaciones"
      >
        <BellIcon size={22} />
        {unreadCount > 0 && <span className="nt-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </button>

      {open && (
        <div className="nt-panel">
          <div className="nt-head">
            <strong>Notificaciones</strong>
            {unreadCount > 0 && <button onClick={markAllSeen}>Marcar todo como leído</button>}
          </div>

          {supported && permission === "default" && (
            <div className="nt-perm">
              Activa los avisos para enterarte aunque tengas esta pestaña en segundo plano.
              <button onClick={requestPermission}>Activar avisos</button>
            </div>
          )}

          {items.length === 0 && <div className="nt-empty">Aún no tienes notificaciones.</div>}

          {items.map((n) => (
            <button
              key={n.key}
              className={`nt-item ${n.read ? "" : "unread"}`}
              onClick={() => {
                close();
                goToPost(n);
              }}
            >
              <div className="nt-avatar">
                <img src={n.fromPhoto || DEFAULT_AVATAR} alt="" />
                <span className="nt-kind">{kindIcon(n)}</span>
              </div>
              <div className="nt-body">
                <div>
                  <Message n={n} />
                </div>
                <div className="nt-time">{timeAgo(n.createdAtMs)}</div>
              </div>
              {!n.read && <span className="nt-dot" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
