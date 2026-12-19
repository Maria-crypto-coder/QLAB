import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { db } from "@/lib/db";
import WindowFrame from "@/components/win/WindowFrame";
import DataGrid from "@/components/win/DataGrid";
import MessageBox from "@/components/win/MessageBox";
import { WinButton, WinCheckbox } from "@/components/win/fields";
import DesestibaOrden from "@/components/produccion/DesestibaOrden";
import FinalizarOrden from "@/components/produccion/FinalizarOrden";
import { columnasOrden } from "@/lib/produccion";

export default function OrdenesWindow({ variant = "emision" }) {
  const navigate = useNavigate();
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [enFinalizar, setEnFinalizar] = useState(null);
  const [enAnular, setEnAnular] = useState(null);
  const [enDesestiba, setEnDesestiba] = useState(null);
  const [message, setMessage] = useState(null);
  const [resaltar, setResaltar] = useState(false);
  const [soloObs, setSoloObs] = useState(false);

  const cargar = async () => {
    try {
      const page = await db.entities.OrdenProduccion.list({ sort: "-orden", limit: 500 });
      setOrdenes(page?.items ?? page ?? []);
    } catch (e) {
      setMessage(`No se pudieron cargar las órdenes.\n\n${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const rows = soloObs ? ordenes.filter((o) => (o.observ || "").trim() !== "") : ordenes;
  const selected = rows.find((o) => o.id === selectedId) || null;

  const imprimir = () => {
    if (!selected) {
      setMessage("Debe seleccionar una orden de producción.");
      return;
    }
    navigate({ to: "/imprimir-orden", search: { orden: selected.orden } });
  };

  const imprimirRef = useRef(imprimir);
  imprimirRef.current = imprimir;

  useEffect(() => {
    const handler = () => imprimirRef.current();
    window.addEventListener("produccion:imprimir", handler);
    return () => window.removeEventListener("produccion:imprimir", handler);
  }, []);

  const conPendiente = (accion) => {
    if (!selected) {
      setMessage("Debe seleccionar una orden de producción.");
      return;
    }
    if (selected.estado !== "pendiente") {
      setMessage(`La orden N° ${selected.orden} ya se encuentra ${selected.estado}.`);
      return;
    }
    accion(selected);
  };

  const abrirDesestiba = (orden) => {
    if (orden.estado !== "finalizada") {
      setMessage(`Para cargar la desestiba, primero debe cerrar la orden N° ${orden.orden}.`);
      return;
    }
    setEnDesestiba(orden);
  };

  // La desestiba se carga con doble clic en su celda.
  const columnas = columnasOrden(variant).map((c) =>
    c.key === "desestiba" ? { ...c, onDoubleClick: abrirDesestiba } : c
  );

  const guardarDesestiba = async (cambios) => {
    await db.entities.OrdenProduccion.update(enDesestiba.id, cambios);
    setEnDesestiba(null);
    await cargar();
  };

  const anular = async (orden) => {
    setEnAnular(null);
    try {
      await db.rpc("anular_orden", { p_orden: orden.orden });
      await cargar();
      setMessage(`Orden de producción N° ${orden.orden} anulada.`);
    } catch (e) {
      setMessage(e.message);
    }
  };

  const handleFinalized = async (orden) => {
    setEnFinalizar(null);
    await cargar();
    setMessage(`Orden de producción N° ${orden.orden} finalizada correctamente.`);
  };

  return (
    <>
      <WindowFrame
        title={variant === "emision" ? "Administrador de Órdenes de producción" : "Administrador de Ordenes de producción"}
        onClose={() => navigate({ to: "/" })}
        className="h-[420px] w-[940px]"
      >
        <div className="flex min-h-0 flex-1 flex-col p-[4px]">
          {loading ? (
            <div className="w2k-sunken flex min-h-0 flex-1 items-center justify-center bg-white text-[11px] text-[#444]">
              Cargando órdenes de producción...
            </div>
          ) : (
            <DataGrid
              columns={columnas}
              rows={rows}
              rowKey={(r) => r.id}
              selectedKey={selectedId}
              onSelect={(r) => setSelectedId(r.id)}
              getRowClass={(row, sel) =>
                row.estado === "anulada"
                  ? "bg-white text-[#808080] line-through"
                  : !sel && resaltar && row.estado === "pendiente"
                    ? "bg-[#ffffcc] font-bold"
                    : "bg-white text-black"
              }
              emptyText="No hay órdenes de producción"
              className="min-h-0 flex-1"
            />
          )}

          <div className="mt-[6px] flex items-center gap-[12px]">
            <span className="flex h-[14px] w-[14px] items-center justify-center bg-[#cc0000] text-[9px] leading-none text-white">
              ▣
            </span>
            <WinCheckbox checked={resaltar} onChange={setResaltar} label="Resaltar pendientes" />
            <WinCheckbox checked={soloObs} onChange={setSoloObs} label="Imprimir observaciones solamente" />
            <div className="ml-auto flex items-center gap-[6px]">
              <WinButton className="w-[84px]" onClick={() => setMessage("La impresión de rótulos no está disponible en esta versión base.")}>
                Rótulos...
              </WinButton>
              <WinButton className="w-[84px]" onClick={() => setMessage("La impresión de proformas no está disponible en esta versión base.")}>
                Proforma...
              </WinButton>
              <WinButton className="w-[84px]" onClick={() => conPendiente(setEnAnular)}>
                Anular...
              </WinButton>
              <WinButton className="w-[84px]" onClick={() => conPendiente(setEnFinalizar)}>
                Finalizar...
              </WinButton>
              <WinButton className="w-[84px]" onClick={() => navigate({ to: "/" })}>
                Cerrar
              </WinButton>
            </div>
          </div>
        </div>
      </WindowFrame>

      {enFinalizar && (
        <FinalizarOrden
          orden={enFinalizar}
          onClose={() => setEnFinalizar(null)}
          onFinalized={handleFinalized}
        />
      )}

      {enDesestiba && (
        <DesestibaOrden orden={enDesestiba} onClose={() => setEnDesestiba(null)} onGuardar={guardarDesestiba} />
      )}

      {enAnular && (
        <MessageBox
          title="Sistema Softway"
          message={`¿Anular la orden de producción N° ${enAnular.orden}?${
            enAnular.reservada ? "\n\nLos insumos reservados vuelven al stock." : ""
          }`}
          buttons={["Sí", "No"]}
          onClose={() => setEnAnular(null)}
          onAction={(label) => (label === "Sí" ? anular(enAnular) : setEnAnular(null))}
        />
      )}

      {message && (
        <MessageBox title="Sistema Softway" message={message} onClose={() => setMessage(null)} />
      )}
    </>
  );
}