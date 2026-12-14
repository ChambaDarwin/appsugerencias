import {
  collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc, Timestamp,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import type { AppUser, PostRef, Reaction, ReactionType } from "../types";
import { notifyReaction, removeReactionNotification } from "./notifications";
import { avisar } from "./push";

const col = (postId: string) => collection(db, "posts", postId, "reactions");

// El id del documento es el uid: garantiza una sola reacción por usuario
export async function setReaction(post: PostRef, user: AppUser, type: ReactionType) {
  await setDoc(doc(db, "posts", post.id, "reactions", user.uid), {
    userId: user.uid,
    type,
    userName: user.name,
    userPhoto: user.photoURL,
    isAdmin: user.role === "admin",
    createdAt: Timestamp.now(),
  });
  avisar("reaccion", post.id);
  await notifyReaction(post, user, type);
}

export async function removeReaction(postId: string, uid: string) {
  await deleteDoc(doc(db, "posts", postId, "reactions", uid));
  await removeReactionNotification(postId, uid);
}

export function subscribeReactions(postId: string, cb: (r: Reaction[]) => void) {
  const q = query(col(postId), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => d.data() as Reaction)));
}
