import { supabase } from "../lib/supabase";
import { compressImage } from "../lib/image";
import type { PostImage } from "../types";

const BUCKET = "posts";

export async function deletePostImages(paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) console.warn("No se pudieron borrar imágenes:", error.message);
}

// Sube las fotos (comprimidas). Si una falla, revierte las ya subidas.
export async function uploadPostImages(uid: string, files: File[]): Promise<PostImage[]> {
  const uploaded: PostImage[] = [];
  try {
    for (const file of files) {
      if (!file.type.startsWith("image/")) throw new Error("Solo se permiten imágenes");
      const blob = await compressImage(file);
      const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      uploaded.push({ url: data.publicUrl, path });
    }
    return uploaded;
  } catch (e) {
    await deletePostImages(uploaded.map((i) => i.path));
    throw e;
  }
}
