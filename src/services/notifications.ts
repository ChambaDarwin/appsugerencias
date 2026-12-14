import {
  addDoc, collection, deleteDoc, doc, onSnapshot, query, setDoc,
  Timestamp, updateDoc, where, writeBatch,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import type {
  AppNotification, AppUser, Comment, PostRef, ReactionType,
} from "../types";

const col = collection(db, "notifications");

function base(user: AppUser, toUserId: string, post: PostRef) {
  return {
    toUserId,
    fromUserId: user.uid,
    fromName: user.name,
    fromPhoto: user.photoURL,
    fromIsAdmin: user.role === "admin",
    postId: post.id,
    read: false,
    createdAt: Timestamp.now(),
    expiresAt: post.expiresAt,
  };
}

// Id fijo por persona y post: si cambia de reacción no se duplica el aviso
export async function notifyReaction(post: PostRef, user: AppUser, type: ReactionType) {
  if (post.authorId === user.uid) return;
  try {
    await setDoc(doc(db, "notifications", `reaction_${post.id}_${user.uid}`), {
      ...base(user, post.authorId, post),
      type: "reaction",
      reactionType: type,
    });
  } catch (e) {
    console.warn("No se pudo notificar la reacción", e);
  }
}

export async function removeReactionNotification(postId: string, uid: string) {
  try {
    await deleteDoc(doc(db, "notifications", `reaction_${postId}_${uid}`));
  } catch {
    /* no existía: no pasa nada */
  }
}

// Comentario → avisa al autor del post. Respuesta → avisa al autor del comentario
// (y al autor del post si es otra persona).
export async function notifyComment(
  post: PostRef,
  user: AppUser,
  text: string,
  parent: Comment | null
) {
  const preview = text.length > 80 ? text.slice(0, 80) + "…" : text;
  const targets = new Map<string, "comment" | "reply">();
  if (parent && parent.authorId !== user.uid) targets.set(parent.authorId, "reply");
  if (post.authorId !== user.uid && !targets.has(post.authorId)) {
    targets.set(post.authorId, "comment");
  }

  await Promise.all(
    [...targets].map(([to, type]) =>
      addDoc(col, { ...base(user, to, post), type, preview }).catch((e) =>
        console.warn("No se pudo notificar", e)
      )
    )
  );
}

export function subscribeMyNotifications(
  uid: string,
  cb: (all: AppNotification[], added: AppNotification[]) => void
) {
  const q = query(col, where("toUserId", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() } as AppNotification));
      const added = snap
        .docChanges()
        .filter((c) => c.type === "added")
        .map((c) => ({ id: c.doc.id, ...c.doc.data() } as AppNotification));
      cb(all, added);
    },
    (err) => console.warn("Notificaciones:", err.message)
  );
}

async function inBatches(ids: string[], apply: (b: ReturnType<typeof writeBatch>, id: string) => void) {
  for (let i = 0; i < ids.length; i += 450) {
    const batch = writeBatch(db);
    ids.slice(i, i + 450).forEach((id) => apply(batch, id));
    await batch.commit();
  }
}

export const markAllNotificationsRead = (ids: string[]) =>
  inBatches(ids, (b, id) => b.update(doc(db, "notifications", id), { read: true }));

export const deleteNotifications = (ids: string[]) =>
  inBatches(ids, (b, id) => b.delete(doc(db, "notifications", id)));

export const markNotificationRead = (id: string) =>
  updateDoc(doc(db, "notifications", id), { read: true });
