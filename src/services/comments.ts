import {
  addDoc, collection, doc, getDocs, onSnapshot, orderBy, query, Timestamp,
  updateDoc, where, writeBatch,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import type { AppUser, Comment, PostRef } from "../types";
import { notifyComment } from "./notifications";
import { avisar } from "./push";

const col = (postId: string) => collection(db, "posts", postId, "comments");

// parent = null → comentario; parent = comentario → respuesta
export async function addComment(
  post: PostRef,
  user: AppUser,
  text: string,
  parent: Comment | null = null
) {
  const ref = await addDoc(col(post.id), {
    text,
    parentId: parent?.id ?? null,
    authorId: user.uid,
    authorName: user.name,
    authorPhoto: user.photoURL,
    isAdmin: user.role === "admin",
    createdAt: Timestamp.now(),
  });
  avisar("comentario", post.id, ref.id);
  await notifyComment(post, user, text, parent);
  return ref;
}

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
