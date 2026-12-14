// Edge Function "push": registra dispositivos y envía los avisos.
// Desplegar con: supabase functions deploy push --no-verify-jwt
// (la sesión se valida aquí con el token de Firebase, no con el de Supabase)
import { createClient } from "npm:@supabase/supabase-js@2";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";
import webpush from "npm:web-push@3.6.7";

const PROYECTO = "escalon1";
const FIRESTORE = `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents`;
const LLAVES = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT")!,
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-firebase-token",
};
const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

// Lee un documento de Firestore con el token del usuario (respeta tus reglas).
async function leer(ruta: string, token: string): Promise<Record<string, string> | null> {
  const r = await fetch(`${FIRESTORE}/${ruta}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const { fields = {} } = await r.json();
  return Object.fromEntries(
    Object.entries(fields as Record<string, { stringValue?: string }>)
      .map(([k, v]) => [k, v.stringValue ?? ""]),
  );
}

const recortar = (t: string) => (t.length > 120 ? t.slice(0, 119) + "…" : t);

interface Aviso { uid?: string; barrio?: string; titulo: string; cuerpo: string }

async function enviar(aviso: Aviso, excepto: string) {
  let consulta = db.from("push_suscripciones").select("endpoint, suscripcion").neq("uid", excepto);
  consulta = aviso.uid ? consulta.eq("uid", aviso.uid) : consulta.eq("barrio", aviso.barrio!);
  const { data, error } = await consulta;
  if (error) throw error;

  await Promise.all((data ?? []).map(async (fila) => {
    try {
      await webpush.sendNotification(
        fila.suscripcion,
        JSON.stringify({ titulo: aviso.titulo, cuerpo: aviso.cuerpo }),
        { TTL: 60 * 60 * 24, urgency: "high" },
      );
    } catch (e) {
      const codigo = (e as { statusCode?: number }).statusCode;
      if (codigo === 404 || codigo === 410) {
        await db.from("push_suscripciones").delete().eq("endpoint", fila.endpoint);
      } else {
        console.error("Error enviando push:", codigo, e);
      }
    }
  }));
}

// true si este evento no se había avisado antes
async function esNuevo(clave: string) {
  const { error } = await db.from("push_enviados").insert({ clave });
  if (error && error.code !== "23505") throw error;
  return !error;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const token = req.headers.get("x-firebase-token") ?? "";
  let uid: string;
  try {
    const { payload } = await jwtVerify(token, LLAVES, {
      issuer: `https://securetoken.google.com/${PROYECTO}`,
      audience: PROYECTO,
    });
    uid = payload.sub!;
  } catch {
    return responder({ error: "Sesión no válida" }, 401);
  }

  try {
    const { accion, id, barrio, suscripcion, endpoint } = await req.json();

    if (accion === "suscribir") {
      // Solo servicios push conocidos, para que nadie haga llamar a otra URL
      const host = new URL(suscripcion.endpoint).hostname;
      if (!/(\.googleapis\.com|\.push\.apple\.com|\.mozilla\.com|\.windows\.com)$/.test(host)) {
        return responder({ error: "Endpoint no permitido" }, 400);
      }
      const { error } = await db.from("push_suscripciones").upsert({
        endpoint: suscripcion.endpoint, uid, barrio, suscripcion,
        actualizado: new Date().toISOString(),
      });
      if (error) throw error;
      return responder({ ok: true });
    }

    if (accion === "desuscribir") {
      await db.from("push_suscripciones").delete().eq("endpoint", endpoint).eq("uid", uid);
      return responder({ ok: true });
    }

    // Los textos y destinatarios salen de Firestore, nunca de lo que mande el navegador.
    if (typeof id !== "string" || !/^[\w-]+$/.test(id)) return responder({ error: "id no válido" }, 400);
    const avisos: Aviso[] = [];

    if (accion === "publicacion") {
      const post = await leer(`posts/${id}`, token);
      const usuario = await leer(`usuarios/${uid}`, token);
      if (!post || post.autorId !== uid || usuario?.rol !== post.barrio) {
        return responder({ error: "No autorizado" }, 403);
      }
      avisos.push({ barrio: post.barrio, titulo: "Nueva publicación", cuerpo: recortar(post.titulo) });
    } else if (accion === "comentario") {
      const c = await leer(`comentarios/${id}`, token);
      if (!c || c.autorId !== uid) return responder({ error: "No autorizado" }, 403);
      const post = await leer(`posts/${c.postId}`, token);
      const padre = c.respuestaA ? await leer(`comentarios/${c.respuestaA}`, token) : null;
      if (padre?.autorId) {
        avisos.push({ uid: padre.autorId, titulo: `${c.autorNombre} te respondió`, cuerpo: recortar(c.texto) });
      }
      if (post && post.autorId !== padre?.autorId) {
        avisos.push({ uid: post.autorId, titulo: `${c.autorNombre} comentó tu publicación`, cuerpo: recortar(c.texto) });
      }
    } else if (accion === "reaccion") {
      const r = await leer(`reacciones/${id}`, token);
      if (!r || r.uid !== uid) return responder({ error: "No autorizado" }, 403);
      const post = await leer(`posts/${r.postId}`, token);
      if (post) {
        const gesto = r.tipo === "love" ? "le encanta" : "le gusta";
        avisos.push({ uid: post.autorId, titulo: `A ${r.nombre} ${gesto} tu publicación`, cuerpo: recortar(post.titulo) });
      }
    } else {
      return responder({ error: "Acción desconocida" }, 400);
    }

    if (await esNuevo(`${accion}:${id}`)) {
      await Promise.all(avisos.map((a) => enviar(a, uid)));
    }
    return responder({ ok: true });
  } catch (e) {
    console.error(e);
    return responder({ error: "Error interno" }, 500);
  }
});
