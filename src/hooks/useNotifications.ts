import { useEffect, useRef, useState } from "react";
import {
  collection, doc, onSnapshot, query, serverTimestamp, Timestamp, updateDoc, where,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import type { AppUser } from "../types";

const canNotify = () => "Notification" in window;

export function useNotifications(user: AppUser) {
  const [count, setCount] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    first.current = true;
    if (canNotify() && Notification.permission === "default") {
      Notification.requestPermission();
    }
    const since = user.lastSeenAt ?? Timestamp.fromMillis(0);
    const q = query(collection(db, "posts"), where("createdAt", ">", since));

    return onSnapshot(q, (snap) => {
      const fresh = snap.docs.filter((d) => d.data().authorId !== user.uid);
      setCount(fresh.length);

      if (!first.current && canNotify() && Notification.permission === "granted") {
        snap.docChanges().forEach((ch) => {
          if (ch.type === "added" && ch.doc.data().authorId !== user.uid) {
            const d = ch.doc.data();
            new Notification(
              d.isAdmin ? "Aviso del Consorcio Escalón" : "Nueva publicación en Escalón",
              { body: String(d.body ?? d.title ?? "").slice(0, 100) }
            );
          }
        });
      }
      first.current = false;
    });
  }, [user.uid, user.lastSeenAt]);

  const markAllSeen = () =>
    updateDoc(doc(db, "users", user.uid), { lastSeenAt: serverTimestamp() });

  return { count, markAllSeen };
}
