import { useState } from "react";
import DataGrid from "@/components/win/DataGrid";
import MessageBox from "@/components/win/MessageBox";
import NumInput from "@/components/win/NumInput";
import { WinButton, WinSelect } from "@/components/win/fields";
import { ajustarPorUso, filaDeLote, fmtCant, fmtQty, problemaInsumo } from "@/lib/produccion";

const CELDA = "h-[15px] w-full bg-white px-[2px] text-right text-[11px] font-bold text-[#0000ff] outline-none";
const suma = (filas, campo) => filas.reduce((s, f) => s + (Number(f[campo]) || 0), 0);

// Análisis realmente utilizados de un insumo al cerrar la orden. Se carga lo usado y lo descartado de
// cada uno; adicional y devuelta salen de ahí.
export default function SumatoriaInsumo({ filas: iniciales, lotes, onClose, onAceptar }) {
  const [filas, setFilas] = useState(iniciales);
  const [loteId, setLoteId] = useState("");
  const [message, setMessage] = useState(null);

  const base = iniciales[0];
  const requerida = suma(filas, "requerida");
  const utilizada = suma(filas, "utilizada");
  const falta = requerida - utilizada;
  const disponibles = lotes.filter((l) => !filas.some((f) => f.lote_id === l.id));
  const elegido = disponibles.find((l) => l.id === loteId) || disponibles[0] || null;

  const cambiar = (fila, campo, valor) => {
    const uso = { utilizada: fila.utilizada, descarte: fila.descarte, [campo]: valor };
    setFilas((prev) => prev.map((f) => (f.id === fila.id ? ajustarPorUso(f, uso.utilizada, uso.descarte) : f)));
  };

  const agregar = () => {
    if (!elegido) return;
    const uso = Math.min(Math.max(falta, 0), Number(elegido.existencias) || 0);
    setFilas((prev) => [...prev, ajustarPorUso(filaDeLote(base, elegido), uso, 0)]);
    setLoteId("");
  };

  const aceptar = () => {
    const problema = filas.map(problemaInsumo).find(Boolean);
    if (problema) {
      setMessage(problema);
      return;
    }
    onAceptar(filas.filter((f) => !f.nuevo || f.adicional > 0));
  };

  const editable = (campo) => (f) => (
    <NumInput
      aria-label={`${campo} ${f.analisis}`}
      value={f[campo]}
      onChange={(n) => cambiar(f, campo, n)}
      className={CELDA}
    />
  );

  const columns = [
    { key: "analisis", label: "Análisis Nº", width: 76 },
    { key: "partida", label: "Partida", width: 70 },
    { key: "vto", label: "Vto.", width: 56 },
    { key: "stock", label: "Stock", width: 78, align: "right", render: (f) => fmtQty(f.stock) },
    { key: "requerida", label: "Requerida", width: 76, align: "right", render: (f) => fmtQty(f.requerida) },
    { key: "utilizada", label: "Utilizada", width: 76, align: "right", render: editable("utilizada") },
    { key: "devuelta", label: "Devuelta", width: 72, align: "right", render: (f) => fmtQty(f.devuelta) },
    {
      key: "descarte",
      label: "Descarte",
      width: 72,
      align: "right",
      headerClass: "!bg-[#ff0000]",
      render: editable("descarte"),
    },
    { key: "disponible", label: "Disponible", width: 78, align: "right", render: (f) => fmtQty(f.disponible) },
    {
      key: "quitar",
      label: "",
      width: 24,
      render: (f) =>
        f.nuevo ? (
          <button
            type="button"
            aria-label={`Quitar análisis ${f.analisis}`}
            onClick={() => setFilas((prev) => prev.filter((x) => x.id !== f.id))}
            className="w2k-btn flex h-[14px] w-[16px] items-center justify-center text-[9px]"
          >
            ✕
          </button>
        ) : null,
    },
  ];

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-2">
      <div className="w-[720px] max-w-full border border-[#0a0a0a] bg-[#d4d0c8] p-[3px] shadow-[2px_2px_0_0_rgba(0,0,0,0.35)]">
        <div className="w2k-title flex h-[18px] items-center gap-1 pl-1 pr-[2px]">
          <span className="flex h-[14px] w-[14px] items-center justify-center bg-[#ffffcc] text-[9px] leading-none text-[#000080]">
            ▤
          </span>
          <span className="flex-1 truncate text-[11px] font-bold text-white">Sumatoria - {base.insumo}</span>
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
          Indique cuánto utilizó de cada análisis. Lo que no utilizó se devuelve al stock; si físicamente no está,
          cárguelo también en Descarte.
        </div>

        <div className="mx-[8px] mt-[6px] flex h-[130px] min-h-0 flex-col">
          <DataGrid columns={columns} rows={filas} rowKey={(f) => f.id} className="min-h-0 flex-1" />
        </div>

        <div className="mt-[6px] flex items-center gap-[6px] px-[8px] text-[11px]">
          <span className="whitespace-nowrap font-bold">Otro análisis:</span>
          {elegido ? (
            <>
              <WinSelect className="w-[380px]" value={elegido.id} onChange={(e) => setLoteId(e.target.value)}>
                {disponibles.map((l) => (
                  <option key={l.id} value={l.id}>
                    {`${l.analisis}  -  Partida ${l.partida || "-"}  -  Vto. ${l.vto || "-"}  -  Stock ${fmtQty(l.existencias)}`}
                  </option>
                ))}
              </WinSelect>
              <WinButton onClick={agregar}>Agregar</WinButton>
            </>
          ) : (
            <span>No hay otro análisis con stock. Puede cargarlo en Lotes de insumos.</span>
          )}
        </div>

        <div className="flex items-center gap-[14px] px-[8px] py-[8px] text-[11px]">
          <span>
            Requerida: <b>{fmtQty(requerida)}</b>
          </span>
          <span>
            Utilizada: <b>{fmtQty(utilizada)}</b>
          </span>
          <span>
            Descarte: <b>{fmtQty(suma(filas, "descarte"))}</b>
          </span>
          {Math.abs(falta) > 0.00001 && (
            <span className="font-bold text-[#cc0000]">
              {falta > 0 ? "Faltan" : "Exceso"}: {fmtCant(Math.abs(falta))} {base.um}
            </span>
          )}
          <div className="flex-1" />
          <WinButton onClick={aceptar}>Aceptar</WinButton>
          <WinButton onClick={onClose}>Cancelar</WinButton>
        </div>
      </div>

      {message && <MessageBox title="Sistema Softway" message={message} onClose={() => setMessage(null)} />}
    </div>
  );
}
