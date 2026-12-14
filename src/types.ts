import type { Timestamp } from "firebase/firestore";

export type Role = "publico" | "admin";

export type ReactionType = "like" | "love" | "wow" | "idea";

export interface AppUser {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  role: Role;
  lastSeenAt?: Timestamp;
}

export interface PostImage {
  url: string;
  path: string; // ruta dentro del bucket de Supabase (para poder borrarla)
}

export interface Post {
  id: string;
  title?: string; // solo posts antiguos; los nuevos no llevan título
  body: string;
  images?: PostImage[];
  isAdmin?: boolean;
  edited?: boolean;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  createdAt: Timestamp;
  expiresAt: Timestamp;
}

export interface Comment {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  isAdmin: boolean;
  parentId?: string | null; // null/undefined = comentario; con valor = respuesta
  createdAt: Timestamp;
}

export interface Reaction {
  userId: string; // también es el id del documento
  type: ReactionType;
  userName: string;
  userPhoto: string;
  isAdmin: boolean;
  createdAt: Timestamp;
}

// Lo mínimo de un post que necesitan reacciones, comentarios y notificaciones
export type PostRef = Pick<Post, "id" | "authorId" | "expiresAt">;

export type NotificationType = "reaction" | "comment" | "reply";

export interface AppNotification {
  id: string;
  toUserId: string;
  type: NotificationType;
  fromUserId: string;
  fromName: string;
  fromPhoto: string;
  fromIsAdmin: boolean;
  postId: string;
  reactionType?: ReactionType;
  preview?: string;
  read: boolean;
  createdAt: Timestamp;
  expiresAt: Timestamp; // igual al del post: la notificación vence con él
}
