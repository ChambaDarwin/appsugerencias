// Cliente de notificaciones push (Web Push + Edge Function de Supabase).
import { auth } from "../firebase/config";
import { supabase } from "../supabase/config";
import type { BarrioSlug } from "../config/barrios";

const CLAVE_PUBLICA = import.meta.env.VITE_VAPID_PUBLIC_KEY as string;

export const pushDisponible = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function llamar(cuerpo: Record<string, unknown>) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) return;
  const { error } = await supabase.functions.invoke("push", {
    body: cuerpo,
    headers: { "x-firebase-token": token },
  });
  if (error) throw error;
}

/** Avisa de un evento. Nunca interrumpe la acción del usuario si falla. */
export function avisar(accion: "publicacion" | "comentario" | "reaccion", id: string) {
  llamar({ accion, id }).catch((e) => console.warn("[push]", e));
}

function claveABytes(base64: string) {
  const texto = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(texto, (c) => c.charCodeAt(0));
}

async function suscripcionActual() {
  const registro = await navigator.serviceWorker.getRegistration("/");
  return (await registro?.pushManager.getSubscription()) ?? null;
}

export async function activarAvisos(barrio: BarrioSlug) {
  // Debe ser lo primero: iPhone exige que venga directo de un toque.
  if ((await Notification.requestPermission()) !== "granted") return false;
  await navigator.serviceWorker.register("/sw.js");
  const registro = await navigator.serviceWorker.ready;
  const suscripcion =
    (await registro.pushManager.getSubscription()) ??
    (await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: claveABytes(CLAVE_PUBLICA),
    }));
  await llamar({ accion: "suscribir", barrio, suscripcion: suscripcion.toJSON() });
  return true;
}

/** Si el dispositivo ya estaba suscrito, actualiza usuario y barrio. */
export async function sincronizarAvisos(barrio: BarrioSlug) {
  if (!pushDisponible() || Notification.permission !== "granted") return false;
  const suscripcion = await suscripcionActual();
  if (!suscripcion) return false;
  await llamar({ accion: "suscribir", barrio, suscripcion: suscripcion.toJSON() });
  return true;
}

/** Al cerrar sesión: este celular deja de recibir avisos de esa cuenta. */
export async function desactivarAvisos() {
  if (!pushDisponible()) return;
  const suscripcion = await suscripcionActual();
  if (!suscripcion) return;
  await llamar({ accion: "desuscribir", endpoint: suscripcion.endpoint });
  await suscripcion.unsubscribe();
}
