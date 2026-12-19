import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { db } from "@/lib/db";
import DisenadorInformes from "@/components/produccion/DisenadorInformes";

export const Route = createFileRoute("/_authed/imprimir-orden")({
  validateSearch: (s) => (s.orden ? { orden: Number(s.orden) } : {}),
  head: () => ({ meta: [{ title: "Imprimir orden de producción" }] }),
  component: ImprimirOrdenPage,
});

function ImprimirOrdenPage() {
  const { orden: numero } = Route.useSearch();
  const [orden, setOrden] = useState(null);
  const [insumos, setInsumos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      if (!numero) {
        setLoading(false);
        return;
      }
      const filas = await db.entities.OrdenProduccion.filter({ orden: numero });
      const o = (filas?.items ?? filas ?? [])[0] || null;
      if (!alive) return;
      setOrden(o);
      if (o) {
        const rows = await db.entities.InsumoOrden.filter({ orden: numero });
        if (!alive) return;
        setInsumos((rows || []).sort((a, b) => (a.seq || 0) - (b.seq || 0)));
      }
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [numero]);

  return (
    <DisenadorInformes
      orden={orden}
      insumos={insumos}
      loading={loading}
      onClose={() => window.history.back()}
    />
  );
}