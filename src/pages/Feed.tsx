import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { cleanupExpiredPosts, subscribePosts } from "../services/posts";
import type { Post } from "../types";
import Composer from "../components/Composer";
import NotificationBell from "../components/NotificationBell";
import PostCard from "../components/PostCard";

export default function Feed() {
  const { logout } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    cleanupExpiredPosts();
    return subscribePosts(setPosts);
  }, []);

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: 16 }}>
      <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Foro Consorcio Escalón</h2>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <NotificationBell />
          <Link to="/perfil">Perfil</Link>
          <button onClick={logout}>Salir</button>
        </div>
      </nav>

      <Composer />

      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      {posts.length === 0 && <p>No hay publicaciones activas.</p>}
    </div>
  );
}
