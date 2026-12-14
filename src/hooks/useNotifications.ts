import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { REACTION_ICON } from "../lib/reactions";
import {
  deleteNotifications, markAllNotificationsRead, subscribeMyNotifications,
} from "../services/notifications";
import { subscribePosts } from "../services/posts";
import { registrarDispositivo } from "../services/push";
import type { AppNotification, AppUser, Post, ReactionType } from "../types";

export interface NotificationItem {
  key: string;
  type: "reaction" | "comment" | "reply" | "post";
  fromName: string;
  fromPhoto: string;
  fromIsAdmin: boolean;
  postId: string;
  reactionType?: ReactionType;
  preview?: string;
  read: boolean;
  createdAtMs: number;
}

/* ---------- Avisos del navegador / sistema ---------- */
let swReg: ServiceWorkerRegistration | null = null;

async function getRegistration() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    swReg ??= await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
    return swReg;
  } catch {
    return null;
  }
}

async function showSystemNotification(title: string, body: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const options = { body, icon: `${import.meta.env.BASE_URL}favicon.svg` };
  const reg = await getRegistration();
  // Si este dispositivo ya recibe push, no se muestra el aviso dos veces
  if (await reg?.pushManager?.getSubscription()) return;
  if (reg) {
    try {
      await reg.showNotification(title, options);
      return;
    } catch {
      /* se intenta el método clásico */
    }
  }
  try {
    new Notification(title, options);
  } catch {
    /* el navegador no lo permite */
  }
}

function personalText(n: AppNotification): { title: string; body: string } {
  const who = n.fromIsAdmin ? `${n.fromName} (ADMIN)` : n.fromName;
  if (n.type === "reaction") {
    const icon = n.reactionType ? REACTION_ICON[n.reactionType] : "";
    return { title: `${who} reaccionó ${icon}`, body: "a tu publicación" };
  }
  if (n.type === "reply") return { title: `${who} respondió a tu comentario`, body: n.preview ?? "" };
  return { title: `${who} comentó tu publicación`, body: n.preview ?? "" };
}

/* ---------- Hook principal ---------- */
export function useNotifications(user: AppUser) {
  const [personal, setPersonal] = useState<AppNotification[]>([]);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification === "undefined" ? "denied" : Notification.permission
  );
  const supported = typeof Notification !== "undefined";

  const firstPersonal = useRef(true);
  const knownPosts = useRef<Set<string> | null>(null);
  const lastSeenMs = user.lastSeenAt?.toMillis() ?? 0;

  // Con el permiso concedido, registra este dispositivo para recibir push
  useEffect(() => {
    registrarDispositivo().catch((e) => console.warn("[push]", e));
  }, [user.uid, permission]);

  // Avisos personales: reacciones, comentarios y respuestas
  useEffect(() => {
    firstPersonal.current = true;
    return subscribeMyNotifications(user.uid, (all, added) => {
      if (!firstPersonal.current) {
        added.forEach((n) => {
          const t = personalText(n);
          showSystemNotification(t.title, t.body);
        });
      }
      firstPersonal.current = false;
      setPersonal(all);
    });
  }, [user.uid]);

  // Publicaciones nuevas de otras personas (incluye los avisos del admin)
  useEffect(() => {
    knownPosts.current = null;
    return subscribePosts((list) => {
      if (knownPosts.current) {
        list
          .filter((p) => !knownPosts.current!.has(p.id) && p.authorId !== user.uid)
          .forEach((p) =>
            showSystemNotification(
              p.isAdmin ? "📢 Aviso del Consorcio Escalón" : `${p.authorName} hizo una publicación`,
              (p.body ?? "").slice(0, 100)
            )
          );
      }
      knownPosts.current = new Set(list.map((p) => p.id));
      setPosts(list);
    });
  }, [user.uid]);

  // Limpieza: borra mis avisos vencidos o de publicaciones que ya no existen
  useEffect(() => {
    if (!posts) return;
    const ids = new Set(posts.map((p) => p.id));
    const now = Date.now();
    const dead = personal.filter(
      (n) =>
        n.expiresAt.toMillis() <= now ||
        (!ids.has(n.postId) && n.createdAt.toMillis() < now - 60_000)
    );
    if (dead.length) deleteNotifications(dead.map((n) => n.id)).catch(() => {});
  }, [personal, posts]);

  const items = useMemo<NotificationItem[]>(() => {
    const now = Date.now();
    const ids = posts ? new Set(posts.map((p) => p.id)) : null;

    const fromPersonal: NotificationItem[] = personal
      .filter((n) => n.expiresAt.toMillis() > now && (!ids || ids.has(n.postId)))
      .map((n) => ({
        key: n.id,
        type: n.type,
        fromName: n.fromName,
        fromPhoto: n.fromPhoto,
        fromIsAdmin: n.fromIsAdmin,
        postId: n.postId,
        reactionType: n.reactionType,
        preview: n.preview,
        read: n.read,
        createdAtMs: n.createdAt.toMillis(),
      }));

    const fromPosts: NotificationItem[] = (posts ?? [])
      .filter((p) => p.authorId !== user.uid && p.expiresAt.toMillis() > now)
      .map((p) => ({
        key: `post_${p.id}`,
        type: "post" as const,
        fromName: p.authorName,
        fromPhoto: p.authorPhoto,
        fromIsAdmin: !!p.isAdmin,
        postId: p.id,
        preview: (p.body ?? "").slice(0, 80),
        read: p.createdAt.toMillis() <= lastSeenMs,
        createdAtMs: p.createdAt.toMillis(),
      }));

    return [...fromPersonal, ...fromPosts].sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [personal, posts, user.uid, lastSeenMs]);

  const unreadCount = items.filter((i) => !i.read).length;

  const markAllSeen = useCallback(async () => {
    const unread = personal.filter((n) => !n.read).map((n) => n.id);
    await Promise.all([
      updateDoc(doc(db, "users", user.uid), { lastSeenAt: serverTimestamp() }),
      markAllNotificationsRead(unread),
    ]);
  }, [personal, user.uid]);

  const requestPermission = async () => {
    if (!supported) return;
    setPermission(await Notification.requestPermission());
    getRegistration();
  };

  return { items, unreadCount, markAllSeen, permission, supported, requestPermission };
}
