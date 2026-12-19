import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { db } from "@/lib/db";
import WindowFrame from "@/components/win/WindowFrame";
import DataGrid from "@/components/win/DataGrid";
import MessageBox from "@/components/win/MessageBox";
import { WinButton } from "@/components/win/fields";
import LoteInsumoForm from "@/components/produccion/LoteInsumoForm";
import { fmtQty } from "@/lib/produccion";

const COLUMNAS = [
  { key: "codigo", label: "Código", width: 92 },
  { key: "insumo", label: "Insumo", width: 260 },
  { key: "analisis", label: "Análisis Nº", width: 84 },
  { key: "partida", label: "Partida", width: 84 },
  { key: "vto", label: "Vto.", width: 70 },
  { key: "existencias", label: "Existencias", width: 96, align: "right", render: (r) => fmtQty(r.existencias) },
  { key: "dp", label: "Dp", width: 40 },
];

export default function LotesInsumosWindow() {
  const navigate = useNavigate();
  const [lotes, setLotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [editar, setEditar] = useState(null);
  const [message, setMessage] = useState(null);
  const [confirmar, setConfirmar] = useState(false);

  const cargar = async () => {
    const page = await db.entities.LoteInsumo.list({ sort: "codigo", limit: 500 });
    setLotes(page?.items ?? page ?? []);
    setLoading(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const selected = lotes.find((l) => l.id === selectedId) || null;

  const modificar = () => {
    if (!selected) {
      setMessage("Debe seleccionar un lote de insumo.");
      return;
    }
    setEditar(selected);
  };

  const eliminar = () => {
    if (!selected) {
      setMessage("Debe seleccionar un lote de insumo.");
      return;
    }
    setConfirmar(true);
  };

  const borrar = async () => {
    setConfirmar(false);
    const lote = selected;
    await db.entities.LoteInsumo.delete(lote.id);
    setSelectedId(null);
    await cargar();
    setMessage(`Lote ${lote.analisis} eliminado correctamente.`);
  };

  const guardar = async (datos) => {
    if (editar && editar.id) {
      await db.entities.LoteInsumo.update(editar.id, datos);
      setMessage(`Lote ${datos.analisis} actualizado correctamente.`);
    } else {
      await db.entities.LoteInsumo.create(datos);
      setMessage(`Lote ${datos.analisis} guardado correctamente.`);
    }
    setEditar(null);
    await cargar();
  };

  return (
    <>
      <WindowFrame
        title="Lotes de insumos"
        onClose={() => navigate({ to: "/" })}
        className="h-[400px] w-[780px]"
      >
        <div className="flex min-h-0 flex-1 flex-col p-[4px]">
          {loading ? (
            <div className="w2k-sunken flex min-h-0 flex-1 items-center justify-center bg-white text-[11px] text-[#444]">
              Cargando lotes de insumos...
            </div>
          ) : (
            <DataGrid
              columns={COLUMNAS}
              rows={lotes}
              rowKey={(r) => r.id}
              selectedKey={selectedId}
              onSelect={(r) => setSelectedId(r.id)}
              emptyText="No hay lotes de insumos cargados"
              headerClass="!bg-white !font-bold"
              className="min-h-0 flex-1"
            />
          )}

          <div className="mt-[6px] flex items-center gap-[6px]">
            <span className="text-[11px] text-[#444]">{lotes.length} registros</span>
            <div className="ml-auto flex items-center gap-[6px]">
              <WinButton className="w-[110px]" onClick={() => setEditar({})}>
                Nuevo...
              </WinButton>
              <WinButton className="w-[110px]" onClick={modificar}>
                Modificar...
              </WinButton>
              <WinButton className="w-[110px]" onClick={eliminar}>
                Eliminar
              </WinButton>
              <WinButton className="w-[110px]" onClick={() => navigate({ to: "/" })}>
                Cerrar
              </WinButton>
            </div>
          </div>
        </div>
      </WindowFrame>

      {editar && (
        <LoteInsumoForm lote={editar.id ? editar : null} onClose={() => setEditar(null)} onGuardar={guardar} />
      )}

      {confirmar && (
        <MessageBox
          title="Sistema Softway"
          message={`¿Eliminar el lote con análisis N° ${selected?.analisis}?`}
          buttons={["Sí", "No"]}
          onClose={() => setConfirmar(false)}
          onAction={(label) => {
            if (label === "Sí") borrar();
            else setConfirmar(false);
          }}
        />
      )}

      {message && <MessageBox title="Sistema Softway" message={message} onClose={() => setMessage(null)} />}
    </>
  );
}