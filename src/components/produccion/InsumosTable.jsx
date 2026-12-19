import DataGrid from "@/components/win/DataGrid";
import NumInput from "@/components/win/NumInput";
import { fmtQty } from "@/lib/produccion";

function CeldaEditable({ row, campo, onCampo }) {
  return (
    <NumInput
      aria-label={`${campo} ${row.codigo} ${row.analisis}`}
      value={row[campo]}
      alSalir
      onChange={(n) => onCampo(row.id, campo, n)}
      className="h-[15px] w-full bg-white px-[2px] text-right text-[11px] font-bold text-[#0000ff] outline-none"
    />
  );
}

export default function InsumosTable({ insumos, onCampo, selectedId, onSelect, loading }) {
  const columns = [
    { key: "codigo", label: "Codigo", width: 74 },
    { key: "insumo", label: "Insumo", width: 180 },
    { key: "analisis", label: "Analisis", width: 48, align: "right" },
    { key: "partida", label: "Partida", width: 54 },
    { key: "vto", label: "Vto", width: 48 },
    { key: "teorica", label: "Teorica", width: 66, align: "right", render: (i) => fmtQty(i.teorica) },
    { key: "ajuste", label: "Ajuste", width: 46, align: "right", render: (i) => fmtQty(i.ajuste) },
    { key: "requerida", label: "Requerida", width: 66, align: "right", render: (i) => fmtQty(i.requerida) },
    { key: "um", label: "Um", width: 36 },
    { key: "utilizada", label: "Utilizada", width: 66, align: "right", render: (i) => fmtQty(i.utilizada) },
    {
      key: "adicional",
      label: "Adicional",
      width: 60,
      align: "right",
      render: (i) => <CeldaEditable row={i} campo="adicional" onCampo={onCampo} />,
    },
    {
      key: "devuelta",
      label: "Devuelta",
      width: 60,
      align: "right",
      render: (i) => <CeldaEditable row={i} campo="devuelta" onCampo={onCampo} />,
    },
    {
      key: "descarte",
      label: "Descarte",
      width: 60,
      align: "right",
      headerClass: "!bg-[#ff0000]",
      render: (i) => <CeldaEditable row={i} campo="descarte" onCampo={onCampo} />,
    },
    { key: "disponible", label: "Disponible", width: 70, align: "right", render: (i) => fmtQty(i.disponible) },
    { key: "stock", label: "Stock", width: 70, align: "right", render: (i) => fmtQty(i.stock) },
    { key: "dp", label: "Dp", width: 26, align: "right" },
  ];

  return (
    <DataGrid
      columns={columns}
      rows={insumos}
      rowKey={(r) => r.id}
      selectedKey={selectedId}
      onSelect={(r) => onSelect(r.id)}
      selectedClass="bg-[#cfe3ff] text-black"
      emptyText={loading ? "Cargando insumos..." : "Sin insumos para esta orden"}
      className="mt-[3px] min-h-0 flex-1"
    />
  );
}