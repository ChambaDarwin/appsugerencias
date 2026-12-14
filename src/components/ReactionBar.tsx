import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { REACTIONS, REACTION_COLOR, REACTION_ICON } from "../lib/reactions";
import { removeReaction, setReaction, subscribeReactions } from "../services/reactions";
import type { PostRef, Reaction, ReactionType } from "../types";
import { CommentIcon, ThumbIcon } from "./icons";
import ReactionsModal from "./ReactionsModal";

interface Props {
  post: PostRef;
  commentCount: number;
  commentsOpen: boolean;
  onToggleComments: () => void;
}

const iconBtn = {
  display: "flex", alignItems: "center", gap: 6, border: "none", background: "transparent",
  padding: "6px 8px", margin: 0, color: "#65676b", fontSize: 15, cursor: "pointer", borderRadius: 8,
} as const;

export default function ReactionBar({ post, commentCount, commentsOpen, onToggleComments }: Props) {
  const postId = post.id;
  const { user } = useAuth();
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const longPressed = useRef(false);

  useEffect(() => subscribeReactions(postId, setReactions), [postId]);

  // En móvil: tocar fuera cierra la barra de reacciones
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setPickerOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const mine = reactions.find((r) => r.userId === user!.uid);

  // Reacciones más usadas primero
  const summary = useMemo(
    () =>
      REACTIONS.map((r) => ({ type: r.type, count: reactions.filter((x) => x.type === r.type).length }))
        .filter((r) => r.count > 0)
        .sort((a, b) => b.count - a.count),
    [reactions]
  );

  const names = reactions.slice(0, 10).map((r) => r.userName).join("\n");

  const choose = async (type: ReactionType) => {
    setPickerOpen(false);
    if (mine?.type === type) await removeReaction(postId, user!.uid);
    else await setReaction(post, user!, type);
  };

  const quickClick = async () => {
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    // Toque rápido: si ya reaccionó la quita; si no, pone "me gusta"
    if (mine) await removeReaction(postId, user!.uid);
    else await setReaction(post, user!, "like");
  };

  const schedule = (open: boolean, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPickerOpen(open), ms);
  };

  return (
    <div
      style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        borderTop: "1px solid #eee", marginTop: 12, paddingTop: 6,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {/* Me gusta / reacciones */}
        <div
          ref={wrapRef}
          style={{ position: "relative" }}
          onMouseEnter={() => schedule(true, 350)}
          onMouseLeave={() => schedule(false, 250)}
        >
          {pickerOpen && (
            <div
              style={{
                position: "absolute", bottom: "100%", left: 0, display: "flex", gap: 4,
                background: "#fff", borderRadius: 30, padding: "6px 10px",
                boxShadow: "0 2px 12px rgba(0,0,0,.25)", zIndex: 20,
              }}
            >
              {REACTIONS.map((r) => (
                <button
                  key={r.type}
                  onClick={() => choose(r.type)}
                  style={{
                    border: "none", background: "transparent", fontSize: 28, padding: 2, margin: 0,
                    cursor: "pointer", transition: "transform .12s", borderRadius: "50%",
                    outline: mine?.type === r.type ? `2px solid ${r.color}` : "none",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.35)")}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                >
                  {r.icon}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={quickClick}
            onTouchStart={() => {
              longPressed.current = false;
              window.clearTimeout(timer.current);
              timer.current = window.setTimeout(() => {
                longPressed.current = true;
                setPickerOpen(true);
              }, 400);
            }}
            onTouchEnd={() => window.clearTimeout(timer.current)}
            onContextMenu={(e) => e.preventDefault()}
            style={{ ...iconBtn, color: mine ? REACTION_COLOR[mine.type] : "#65676b" }}
          >
            {mine ? <span style={{ fontSize: 24, lineHeight: 1 }}>{REACTION_ICON[mine.type]}</span> : <ThumbIcon />}
            {reactions.length > 0 && <span>{reactions.length}</span>}
          </button>
        </div>

        {/* Comentar */}
        <button
          onClick={onToggleComments}
          style={{ ...iconBtn, color: commentsOpen ? "#1877f2" : "#65676b" }}
        >
          <CommentIcon />
          {commentCount > 0 && <span>{commentCount}</span>}
        </button>
      </div>

      {/* Iconos apilados: abren la lista de quién reaccionó */}
      {reactions.length > 0 && (
        <div
          onClick={() => setModalOpen(true)}
          title={names}
          style={{ display: "flex", cursor: "pointer", paddingRight: 4 }}
        >
          {summary.slice(0, 3).map((s, i) => (
            <span
              key={s.type}
              style={{
                marginLeft: i === 0 ? 0 : -6, background: "#fff", borderRadius: "50%",
                fontSize: 16, lineHeight: "22px", width: 24, height: 24, textAlign: "center",
                boxShadow: "0 0 0 2px #fff",
              }}
            >
              {REACTION_ICON[s.type]}
            </span>
          ))}
        </div>
      )}

      {modalOpen && <ReactionsModal reactions={reactions} onClose={() => setModalOpen(false)} />}
    </div>
  );
}
