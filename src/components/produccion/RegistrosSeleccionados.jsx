import { useEffect, useState } from "react";
import { db } from "@/lib/db";
import DataGrid from "@/components/win/DataGrid";
import NumInput from "@/components/win/NumInput";
import { WinButton } from "@/components/win/fields";
import { fmtQty, ordenarLotes } from "@/lib/produccion";

export default function RegistrosSeleccionados({ insumo, onClose, onAceptar }) {
  const [lotes, setLotes] = useState([]);
  const [selId, setSelId] = useState(null);
  const [cantidad, setCantidad] = useState(null); // null = la que ya tenía la orden

  const loteActual = insumo.sugerido?.id;

  useEffect(() => {
    let alive = true;
    db.entities.LoteInsumo.filter({ codigo: insumo.codigo }).then((rows) => {
      if (!alive) return;
      const lista = ordenarLotes((rows || []).filter((l) => Number(l.existencias) > 0)).map((l, i) => ({ ...l, nro: i + 1 }));
      setLotes(lista);
      setSelId((lista.find((l) => l.id === loteActual) || lista[0])?.id ?? null);
    });
    return () => {
      alive = false;
    };
  }, [insumo.codigo, loteActual]);

  const lote = lotes.find((l) => l.id === selId) || null;

  const columns = [
    {
      key: "nro",
      label: "Registro",
      width: 70,
      render: (r, selected) => (
        <span className="flex items-center gap-[4px]">
          <span className="flex h-[12px] w-[12px] items-center justify-center border border-[#808080] bg-white text-[9px] leading-none text-black">
            {selected ? "✓" : ""}
          </span>
          <span>{r.nro}</span>
        </span>
      ),
    },
    { key: "analisis", label: "Análisis Nº", width: 104 },
    { key: "partida", label: "Partida", width: 84 },
    { key: "vto", label: "Vto.", width: 70 },
    { key: "existencias", label: "Existencias", width: 104, align: "right", render: (r) => fmtQty(r.existencias) },
  ];

  const aceptar = () => {
    if (!lote) return;
    const inicio = lotes.findIndex((l) => l.id === lote.id);
    // Un semielaborado sale de un solo lote; el resto sigue con los lotes siguientes si no alcanza.
    const ids = insumo.esSemi ? [lote.id] : [...lotes.slice(inicio), ...lotes.slice(0, inicio)].map((l) => l.id);
    onAceptar({ ids, cantidad: cantidad ?? undefined });
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-2">
      <div className="w-[540px] max-w-full border border-[#0a0a0a] bg-[#d4d0c8] p-[3px] shadow-[2px_2px_0_0_rgba(0,0,0,0.35)]">
        <div className="w2k-title flex h-[18px] items-center gap-1 pl-1 pr-[2px]">
          <span className="flex h-[14px] w-[14px] items-center justify-center bg-[#ffffcc] text-[9px] leading-none text-[#000080]">
            ▤
          </span>
          <span className="flex-1 truncate text-[11px] font-bold text-white">Registros seleccionados</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w2k-btn flex h-[14px] w-[16px] items-center justify-center text-[9px]"
          >
            ✕
          </button>
        </div>

        <div className="px-[8px] pt-[6px] text-[11px] leading-[14px]">
          {insumo.esSemi
            ? "Elija el lote de la etapa anterior que va a utilizar. Lo que no use queda disponible para otra orden."
            : "Elija el primer lote a utilizar. Si no alcanza, se completa con los siguientes de la lista."}
        </div>

        <div className="mx-[8px] mt-[6px] flex h-[230px] min-h-0 flex-col">
          <DataGrid
            columns={columns}
            rows={lotes}
            rowKey={(r) => r.id}
            selectedKey={selId}
            onSelect={(r) => setSelId(r.id)}
            emptyText="Sin análisis cargados para este insumo"
            className="min-h-0 flex-1"
          />
        </div>

        <div className="flex items-center gap-[6px] px-[8px] py-[8px]">
          <span className="w-[66px] text-[11px] font-bold leading-[13px]">Cantidad requerida:</span>
          <NumInput
            className="w2k-field h-[18px] w-[86px] px-[3px] text-right text-[11px] font-bold text-[#0000ff]"
            value={cantidad ?? insumo.requerida}
            onChange={setCantidad}
          />
          <div className="flex-1" />
          <WinButton onClick={aceptar} disabled={!lote}>
            Aceptar
          </WinButton>
        </div>
      </div>
    </div>
  );
}