import {
  addDoc, collection, doc, getDocs, onSnapshot, orderBy, query,
  Timestamp, updateDoc, where, writeBatch, type DocumentReference,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import type { AppUser, Post, PostImage } from "../types";
import { deletePostImages, uploadPostImages } from "./storage";
import { avisar } from "./push";

const postsCol = collection(db, "posts");
const DAY_MS = 24 * 60 * 60 * 1000;

export async function createPost(user: AppUser, body: string, files: File[]) {
  const images = await uploadPostImages(user.uid, files);
  try {
    const ref = await addDoc(postsCol, {
      body,
      images,
      isAdmin: user.role === "admin",
      authorId: user.uid,
      authorName: user.name,
      authorPhoto: user.photoURL,
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromMillis(Date.now() + DAY_MS),
    });
    avisar("publicacion", ref.id);
    return ref;
  } catch (e) {
    await deletePostImages(images.map((i) => i.path));
    throw e;
  }
}

// keep = fotos existentes que se conservan; newFiles = fotos nuevas a subir
export async function updatePost(post: Post, body: string, keep: PostImage[], newFiles: File[]) {
  const added = await uploadPostImages(post.authorId, newFiles);
  try {
    await updateDoc(doc(db, "posts", post.id), {
      body,
      images: [...keep, ...added],
      edited: true,
    });
  } catch (e) {
    await deletePostImages(added.map((i) => i.path));
    throw e;
  }
  const kept = new Set(keep.map((i) => i.path));
  await deletePostImages((post.images ?? []).filter((i) => !kept.has(i.path)).map((i) => i.path));
}

// Borra el post con TODO lo que cuelga de él: comentarios, respuestas, reacciones y fotos.
// El post va en el primer lote (máx. 450 operaciones por lote).
export async function deletePostCascade(post: Pick<Post, "id" | "images">) {
  const [comments, reactions] = await Promise.all([
    getDocs(collection(db, "posts", post.id, "comments")),
    getDocs(collection(db, "posts", post.id, "reactions")),
  ]);

  const refs: DocumentReference[] = [doc(db, "posts", post.id)];
  comments.forEach((d) => refs.push(d.ref));
  reactions.forEach((d) => refs.push(d.ref));

  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);
    refs.slice(i, i + 450).forEach((r) => batch.delete(r));
    await batch.commit();
  }

  await deletePostImages((post.images ?? []).map((i) => i.path));
}

// Solo posts vigentes, en tiempo real
export function subscribePosts(cb: (posts: Post[]) => void) {
  const q = query(
    postsCol,
    where("expiresAt", ">", Timestamp.now()),
    orderBy("expiresAt", "desc")
  );
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Post)))
  );
}

// Limpieza: la ejecuta cualquier cliente al abrir la app
export async function cleanupExpiredPosts() {
  const q = query(postsCol, where("expiresAt", "<=", Timestamp.now()));
  const snap = await getDocs(q);
  for (const d of snap.docs) {
    try {
      await deletePostCascade({ id: d.id, images: (d.data() as Post).images });
    } catch (e) {
      console.warn("No se pudo limpiar", d.id, e);
    }
  }
}
