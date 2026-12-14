import { useEffect, useState } from "react";
import { activarAvisos, pushDisponible, sincronizarAvisos } from "../push/push";
import type { BarrioSlug } from "../config/barrios";

export default function BotonAvisos({ barrio }: { barrio: BarrioSlug }) {
  const [activo, setActivo] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    sincronizarAvisos(barrio).then(setActivo).catch((e) => console.warn("[push]", e));
  }, [barrio]);

  if (!pushDisponible() || activo) return null;

  const activar = async () => {
    setOcupado(true);
    try {
      const ok = await activarAvisos(barrio);
      setActivo(ok);
      if (!ok) window.alert("Los avisos están bloqueados. Actívalos en los ajustes del navegador.");
    } catch (e) {
      console.error("[push]", e);
      window.alert("No se pudieron activar los avisos. Inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <button
      onClick={activar}
      disabled={ocupado}
      className="border border-[var(--accent)] px-4 py-2 text-sm text-[var(--accent)] disabled:opacity-50"
    >
      {ocupado ? "Activando..." : "Activar avisos"}
    </button>
  );
}
