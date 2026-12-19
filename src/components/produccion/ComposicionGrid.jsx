import DataGrid from "@/components/win/DataGrid";
import NumInput from "@/components/win/NumInput";
import { fmtQty } from "@/lib/produccion";

const MIN_ROWS = 40;

// Rojo: no hay ningún análisis cargado. Amarillo: falta elegirlo. Blanco: ya está elegido (con la letra
// en rojo si lo elegido no sirve, por ejemplo porque no alcanza).
function colorFila(r) {
  if (r.vacio) return "bg-white text-black";
  if (r.sinAnalisis) return "bg-[#ff0000] text-black";
  if (!r.lote) return "bg-[#ffff99] text-black";
  return r.problema ? "bg-white text-[#cc0000]" : "bg-white text-black";
}

export default function ComposicionGrid({ filas, selectedIdx, onSelect, onRequerida }) {
  const relleno = Array.from({ length: Math.max(0, MIN_ROWS - filas.length) }, (_, i) => ({
    idx: `v${i}`,
    vacio: true,
  }));
  const rows = [...filas, ...relleno];

  const columns = [
    {
      key: "insumo",
      label: "Insumo",
      width: 172,
      render: (r) =>
        r.vacio ? null : (
          // Solo esta celda marca la fila actual, para no tapar el color del estado.
          <span className={r.idx === selectedIdx ? "-mx-[3px] block truncate bg-[#0a246a] px-[3px] text-white" : ""}>
            {r.insumo}
          </span>
        ),
    },
    {
      key: "requerida",
      label: "Requerida",
      width: 64,
      align: "right",
      render: (r) =>
        r.vacio ? null : (
          <NumInput
            aria-label={`requerida ${r.codigo}`}
            value={r.requerida}
            onChange={(n) => onRequerida && onRequerida(r.idx, n)}
            className="h-[15px] w-full bg-transparent px-[2px] text-right text-[11px] font-bold text-[#000] outline-none"
          />
        ),
    },
    { key: "um", label: "Unabre", width: 44, render: (r) => (r.vacio ? null : r.um) },
    {
      key: "utilizada",
      label: "Utilizada",
      width: 60,
      align: "right",
      render: (r) => (r.vacio ? null : fmtQty(r.utilizada)),
    },
    { key: "stock", label: "Stock", width: 64, align: "right", render: (r) => (r.vacio ? null : fmtQty(r.stock)) },
    {
      key: "diferencia",
      label: "Diferencia",
      width: 64,
      align: "right",
      render: (r) => (r.vacio ? null : fmtQty(r.diferencia)),
    },
    { key: "dp", label: "Dp", width: 30, render: (r) => (r.vacio ? null : r.dp) },
    { key: "codigo", label: "Insumoid", width: 76, render: (r) => (r.vacio ? null : r.codigo) },
    { key: "st", label: "St", width: 26 },
  ];

  return (
    <DataGrid
      columns={columns}
      rows={rows}
      rowKey={(r) => r.idx}
      onSelect={(r) => !r.vacio && onSelect(r.idx)}
      getRowClass={colorFila}
      emptyText=""
      headerClass="!bg-white !font-bold"
      className="min-h-0 flex-1"
    />
  );
}