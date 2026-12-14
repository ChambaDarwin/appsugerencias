// Notificaciones push (llegan con la app cerrada). Las envía la Edge Function "push".
import { auth } from "../lib/firebase";
import { supabase } from "../lib/supabase";

const CLAVE_PUBLICA: string = import.meta.env.VITE_VAPID_PUBLIC_KEY ?? "";

export const pushDisponible = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function llamar(body: Record<string, unknown>) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) return;
  const { error } = await supabase.functions.invoke("push", {
    body,
    headers: { "x-firebase-token": token },
  });
  if (error) throw error;
}

/** Avisa de un evento. Si falla, no interrumpe lo que hacía el usuario. */
export function avisar(accion: "publicacion" | "comentario" | "reaccion", postId: string, id?: string) {
  llamar({ accion, postId, id }).catch((e) => console.warn("[push]", e));
}

function claveABytes(base64: string) {
  const texto = atob(
    (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")
  );
  return Uint8Array.from(texto, (c) => c.charCodeAt(0));
}

/** Registra este dispositivo. Requiere que el permiso ya esté concedido. */
export async function registrarDispositivo() {
  if (!pushDisponible() || Notification.permission !== "granted") return;
  await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
  const registro = await navigator.serviceWorker.ready;
  const suscripcion =
    (await registro.pushManager.getSubscription()) ??
    (await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: claveABytes(CLAVE_PUBLICA),
    }));
  await llamar({ accion: "suscribir", suscripcion: suscripcion.toJSON() });
}

/** Al cerrar sesión, este dispositivo deja de recibir avisos. */
export async function quitarDispositivo() {
  if (!pushDisponible()) return;
  const registro = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL);
  const suscripcion = await registro?.pushManager.getSubscription();
  if (!suscripcion) return;
  await llamar({ accion: "desuscribir", endpoint: suscripcion.endpoint });
  await suscripcion.unsubscribe();
}
