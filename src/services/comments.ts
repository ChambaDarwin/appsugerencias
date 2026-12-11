import {
  addDoc, collection, doc, getDocs, onSnapshot, orderBy, query, Timestamp,
  updateDoc, where, writeBatch,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import type { AppUser, Comment } from "../types";

const col = (postId: string) => collection(db, "posts", postId, "comments");

// parentId = null → comentario; parentId = id de un comentario → respuesta
export const addComment = (
  postId: string,
  user: AppUser,
  text: string,
  parentId: string | null = null
) =>
  addDoc(col(postId), {
    text,
    parentId,
    authorId: user.uid,
    authorName: user.name,
    authorPhoto: user.photoURL,
    isAdmin: user.role === "admin",
    createdAt: Timestamp.now(),
  });

export const updateComment = (postId: string, id: string, text: string) =>
  updateDoc(doc(db, "posts", postId, "comments", id), { text });

// Elimina el comentario y todas sus respuestas
export async function deleteCommentCascade(postId: string, id: string) {
  const replies = await getDocs(query(col(postId), where("parentId", "==", id)));
  const batch = writeBatch(db);
  replies.forEach((r) => batch.delete(r.ref));
  batch.delete(doc(db, "posts", postId, "comments", id));
  await batch.commit();
}

export function subscribeComments(postId: string, cb: (c: Comment[]) => void) {
  const q = query(col(postId), orderBy("createdAt", "asc"));
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Comment)))
  );
}
