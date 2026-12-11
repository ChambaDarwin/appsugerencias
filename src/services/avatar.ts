import { updateProfile } from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { compressImage } from "../lib/image";
import { supabase } from "../lib/supabase";

export async function uploadAvatar(uid: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Debe ser una imagen");
  if (file.size > 10 * 1024 * 1024) throw new Error("La imagen pesa más de 10 MB");

  // Se reduce a 512 px antes de subirla
  const blob = await compressImage(file, 512, 0.85);

  const path = `${uid}/avatar`;
  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, blob, { upsert: true, contentType: "image/jpeg" });
  if (error) throw error;

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  const url = `${data.publicUrl}?t=${Date.now()}`; // evita caché

  await updateDoc(doc(db, "users", uid), { photoURL: url });
  if (auth.currentUser) await updateProfile(auth.currentUser, { photoURL: url });
  return url;
}
