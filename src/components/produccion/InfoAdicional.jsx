import DataGrid from "@/components/win/DataGrid";
import NumInput from "@/components/win/NumInput";
import { WinButton } from "@/components/win/fields";
import { fmtQty } from "@/lib/produccion";

const EDITABLE = "h-[15px] w-full px-[2px] text-[11px] font-bold text-[#000] outline-none";
const MIN_ROWS = 40;

export default function InfoAdicional({ insumo, filas = [], onAjuste, onCampo, onSumatoria, onLimpiar }) {
  const estado = insumo?.problema ? "Con observaciones." : "Correctamente procesado.";
  const accion = insumo?.problema || "Ninguna.";

  const relleno = Array.from({ length: Math.max(0, MIN_ROWS - filas.length) }, (_, i) => ({
    idx: `v${i}`,
    vacio: true,
  }));
  const rows = [...filas, ...relleno];

  const columns = [
    { key: "tipo", label: "T", width: 22, render: (r) => (r.vacio ? null : r.tipo) },
    {
      key: "analisis",
      label: "Número",
      width: 60,
      render: (r) => {
        if (r.vacio) return null;
        if (r.fijo) return r.analisis;
        return (
          <input
            value={r.analisisRaw ?? ""}
            onChange={(e) => onCampo && onCampo("analisis", e.target.value)}
            className={`${EDITABLE} bg-white`}
          />
        );
      },
    },
    {
      key: "vencimiento",
      label: "Vencmto",
      width: 58,
      render: (r) => {
        if (r.vacio) return null;
        if (r.fijo) return r.vencimiento;
        return (
          <input
            value={r.vtoRaw ?? ""}
            onChange={(e) => onCampo && onCampo("vto", e.target.value)}
            className={`${EDITABLE} bg-white`}
          />
        );
      },
    },
    {
      key: "requerida",
      label: "C.Teórica",
      width: 64,
      align: "right",
      render: (r) => (r.vacio ? null : fmtQty(r.requerida)),
    },
    {
      key: "ajuste",
      label: "Ajuste",
      width: 58,
      align: "right",
      render: (r) => {
        if (r.vacio) return <div className="h-[15px] w-full bg-[#ffff99]" />;
        if (r.fijo) return <div className="h-[15px] w-full bg-[#ffff99]" />;
        return (
          <NumInput
            aria-label="ajuste"
            value={r.ajuste}
            onChange={onAjuste}
            className={`${EDITABLE} bg-[#ffff99] text-right`}
          />
        );
      },
    },
    {
      key: "real",
      label: "C.Real",
      width: 58,
      align: "right",
      render: (r) => (r.vacio ? null : fmtQty(r.requerida + r.ajuste)),
    },
    {
      key: "stock",
      label: "Stock",
      width: 62,
      align: "right",
      render: (r) => (r.vacio ? null : fmtQty(r.stock)),
    },
    { key: "factor", label: "Factor", width: 60, align: "right", render: (r) => (r.vacio ? null : r.factor) },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-[2px] text-center text-[11px]">Información Adicional</div>

      <div className="w2k-sunken h-[62px] shrink-0 overflow-auto bg-white px-[4px] py-[2px] text-[11px] leading-[15px] text-[#0000ff]">
        {insumo ? (
          <>
            <div>Insumo: {insumo.insumo}</div>
            <div>Estado: {estado}</div>
            <div>Acción: {accion}</div>
          </>
        ) : (
          <div>Sin insumo seleccionado.</div>
        )}
      </div>

      <div className="mt-[4px] flex min-h-0 flex-1 gap-[4px]">
        <DataGrid
          columns={columns}
          rows={rows}
          rowKey={(r) => r.idx ?? "detalle"}
          emptyText=""
          headerClass="!bg-white !font-bold"
          className="min-h-0 flex-1"
        />
        <div className="flex w-[26px] shrink-0 flex-col gap-[4px]">
          <WinButton onClick={onSumatoria} className="w-[24px] px-0">
            Σ
          </WinButton>
          <WinButton onClick={onLimpiar} className="w-[24px] px-0 !bg-[#ff0000]">
            ✕
          </WinButton>
        </div>
      </div>
    </div>
  );
}