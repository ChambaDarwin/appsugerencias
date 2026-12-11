import {
  collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc, Timestamp,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import type { AppUser, Reaction, ReactionType } from "../types";

const col = (postId: string) => collection(db, "posts", postId, "reactions");

// El id del documento es el uid: garantiza una sola reacción por usuario
export const setReaction = (postId: string, user: AppUser, type: ReactionType) =>
  setDoc(doc(db, "posts", postId, "reactions", user.uid), {
    userId: user.uid,
    type,
    userName: user.name,
    userPhoto: user.photoURL,
    isAdmin: user.role === "admin",
    createdAt: Timestamp.now(),
  });

export const removeReaction = (postId: string, uid: string) =>
  deleteDoc(doc(db, "posts", postId, "reactions", uid));

export function subscribeReactions(postId: string, cb: (r: Reaction[]) => void) {
  const q = query(col(postId), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => d.data() as Reaction)));
}
