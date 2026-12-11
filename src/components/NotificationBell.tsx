import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../hooks/useNotifications";

export default function NotificationBell() {
  const { user } = useAuth();
  const { count, markAllSeen } = useNotifications(user!);
  return (
    <button onClick={markAllSeen} title="Marcar como vistos" style={{ position: "relative" }}>
      🔔
      {count > 0 && (
        <span
          style={{
            position: "absolute", top: -6, right: -8, background: "crimson",
            color: "#fff", borderRadius: 10, padding: "0 6px", fontSize: 12,
          }}
        >
          {count}
        </span>
      )}
    </button>
  );
}
