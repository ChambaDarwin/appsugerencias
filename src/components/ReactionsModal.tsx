import { useState, type CSSProperties } from "react";
import { REACTIONS, REACTION_ICON } from "../lib/reactions";
import { DEFAULT_AVATAR } from "../lib/defaults";
import type { Reaction, ReactionType } from "../types";

interface Props {
  reactions: Reaction[];
  onClose: () => void;
}

export default function ReactionsModal({ reactions, onClose }: Props) {
  const [tab, setTab] = useState<"all" | ReactionType>("all");

  const counts = REACTIONS.map((r) => ({
    ...r,
    count: reactions.filter((x) => x.type === r.type).length,
  })).filter((r) => r.count > 0);

  const list = tab === "all" ? reactions : reactions.filter((r) => r.type === tab);

  const tabStyle = (active: boolean): CSSProperties => ({
    border: "none",
    borderBottom: active ? "3px solid #1877f2" : "3px solid transparent",
    borderRadius: 0,
    background: "transparent",
    padding: "8px 10px",
    fontWeight: active ? 700 : 400,
  });

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,.5)",
        display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#fff", borderRadius: 12, width: "min(420px, 92vw)",
          maxHeight: "70vh", display: "flex", flexDirection: "column",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", borderBottom: "1px solid #ddd", padding: "0 8px" }}>
          <div style={{ display: "flex", flex: 1, overflowX: "auto" }}>
            <button style={tabStyle(tab === "all")} onClick={() => setTab("all")}>
              Todos {reactions.length}
            </button>
            {counts.map((r) => (
              <button key={r.type} style={tabStyle(tab === r.type)} onClick={() => setTab(r.type)}>
                {r.icon} {r.count}
              </button>
            ))}
          </div>
          <button onClick={onClose} style={{ border: "none", background: "transparent", fontSize: 18 }}>
            ✕
          </button>
        </div>

        <ul style={{ listStyle: "none", margin: 0, padding: 12, overflowY: "auto" }}>
          {list.map((r) => (
            <li key={r.userId} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0" }}>
              <div style={{ position: "relative" }}>
                <img
                  src={r.userPhoto || DEFAULT_AVATAR}
                  width={40}
                  height={40}
                  style={{ borderRadius: "50%", objectFit: "cover" }}
                />
                <span style={{ position: "absolute", right: -4, bottom: -4, fontSize: 16 }}>
                  {REACTION_ICON[r.type]}
                </span>
              </div>
              <strong>{r.userName}</strong>
              {r.isAdmin && (
                <span style={{ background: "#2563eb", color: "#fff", fontSize: 11, padding: "1px 6px", borderRadius: 4 }}>
                  ✔ ADMIN
                </span>
              )}
            </li>
          ))}
          {list.length === 0 && <li>Sin reacciones.</li>}
        </ul>
      </div>
    </div>
  );
}
