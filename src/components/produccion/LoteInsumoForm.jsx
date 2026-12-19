import { useState } from "react";
import NumInput from "@/components/win/NumInput";
import { WinButton } from "@/components/win/fields";

const CAMPO = "w2k-field h-[18px] w-full px-[2px] text-[11px] font-bold text-[#0000ff]";
const ETIQUETA = "mb-[1px] block whitespace-nowrap text-[11px] font-bold";

export default function LoteInsumoForm({ lote, onClose, onGuardar }) {
  const [form, setForm] = useState({
    codigo: lote?.codigo || "",
    insumo: lote?.insumo || "",
    analisis: lote?.analisis || "",
    partida: lote?.partida || "",
    vto: lote?.vto || "",
    existencias: Number(lote?.existencias) || 0,
    dp: lote?.dp || "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }));

  const guardar = async () => {
    if (!form.codigo.trim() || !form.analisis.trim()) {
      setError("Ingrese el código del insumo y el número de análisis.");
      return;
    }
    setSaving(true);
    await onGuardar({
      codigo: form.codigo.trim(),
      insumo: form.insumo.trim(),
      analisis: form.analisis.trim(),
      partida: form.partida.trim(),
      vto: form.vto.trim(),
      existencias: form.existencias,
      dp: form.dp.trim(),
    });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-2">
      <div className="w-[430px] max-w-full border border-[#0a0a0a] bg-[#d4d0c8] p-[3px] shadow-[2px_2px_0_0_rgba(0,0,0,0.35)]">
        <div className="w2k-title flex h-[18px] items-center pl-1 pr-[2px]">
          <span className="flex-1 truncate text-[11px] font-bold text-white">
            {lote ? "Modificar lote de insumo" : "Nuevo lote de insumo"}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w2k-btn flex h-[14px] w-[16px] items-center justify-center text-[9px]"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-2 gap-[6px] p-[8px]">
          <div>
            <span className={ETIQUETA}>Número de insumo</span>
            <input className={CAMPO} value={form.codigo} onChange={(e) => set("codigo", e.target.value)} />
          </div>
          <div>
            <span className={ETIQUETA}>Análisis Nº</span>
            <input className={CAMPO} value={form.analisis} onChange={(e) => set("analisis", e.target.value)} />
          </div>
          <div className="col-span-2">
            <span className={ETIQUETA}>Insumo</span>
            <input className={CAMPO} value={form.insumo} onChange={(e) => set("insumo", e.target.value)} />
          </div>
          <div>
            <span className={ETIQUETA}>Partida</span>
            <input className={CAMPO} value={form.partida} onChange={(e) => set("partida", e.target.value)} />
          </div>
          <div>
            <span className={ETIQUETA}>Vencimiento</span>
            <input className={CAMPO} value={form.vto} onChange={(e) => set("vto", e.target.value)} />
          </div>
          <div>
            <span className={ETIQUETA}>Existencias</span>
            <NumInput
              aria-label="existencias"
              className={`${CAMPO} text-right`}
              value={form.existencias}
              onChange={(n) => set("existencias", n)}
            />
          </div>
          <div>
            <span className={ETIQUETA}>Depósito</span>
            <input className={CAMPO} value={form.dp} onChange={(e) => set("dp", e.target.value)} />
          </div>
        </div>

        {error && <div className="px-[8px] pb-[4px] text-[11px] text-[#cc0000]">{error}</div>}

        <div className="flex justify-end gap-[6px] px-[8px] pb-[8px]">
          <WinButton onClick={guardar} disabled={saving}>
            Guardar
          </WinButton>
          <WinButton onClick={onClose}>Cancelar</WinButton>
        </div>
      </div>
    </div>
  );
}