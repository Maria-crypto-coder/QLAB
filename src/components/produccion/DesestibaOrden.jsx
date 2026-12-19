import { useState } from "react";
import { WinButton, WinInput } from "@/components/win/fields";
import { ahoraStr, hoyStr } from "@/lib/produccion";

// El sistema guarda dd/mm/aaaa; el campo de fecha del navegador usa aaaa-mm-dd.
const invertir = (fecha, de, a) => (fecha ? fecha.split(de).reverse().join(a) : "");

// Fecha de desestiba de una orden ya cerrada. onGuardar recibe los campos a actualizar.
export default function DesestibaOrden({ orden, onClose, onGuardar }) {
  const [fecha, setFecha] = useState(invertir(orden.desestiba || hoyStr(), "/", "-"));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const cierre = invertir(orden.fcierre, "/", "-");

  const guardar = async (cambios) => {
    setSaving(true);
    try {
      await onGuardar(cambios);
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  };

  const aceptar = () => {
    if (!fecha) return setError("Ingrese una fecha válida.");
    if (cierre && fecha < cierre) return setError(`No puede ser anterior al cierre (${orden.fcierre}).`);
    guardar({ desestiba: invertir(fecha, "-", "/"), desestibau: `${hoyStr()} ${ahoraStr()}` });
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-2">
      <div className="w-[270px] border border-[#0a0a0a] bg-[#d4d0c8] p-[3px] shadow-[2px_2px_0_0_rgba(0,0,0,0.35)]">
        <div className="w2k-title flex h-[18px] items-center pl-1 pr-[2px]">
          <span className="flex-1 truncate text-[11px] font-bold text-white">Desestiba - Orden N° {orden.orden}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w2k-btn flex h-[14px] w-[16px] items-center justify-center text-[9px]"
          >
            ✕
          </button>
        </div>

        <label className="flex items-center gap-[8px] px-[10px] pt-[12px] text-[11px] font-bold">
          Fecha:
          <WinInput
            type="date"
            autoFocus
            value={fecha}
            onChange={(e) => {
              setFecha(e.target.value);
              setError("");
            }}
            className="font-bold"
          />
        </label>
        <div className="min-h-[18px] px-[10px] pt-[4px] text-[11px] text-[#cc0000]">{error}</div>

        <div className="flex justify-center gap-[6px] px-[10px] pb-[8px] pt-[4px]">
          <WinButton onClick={aceptar} disabled={saving}>
            Aceptar
          </WinButton>
          {orden.desestiba && (
            <WinButton onClick={() => guardar({ desestiba: "", desestibau: "" })} disabled={saving}>
              Borrar
            </WinButton>
          )}
          <WinButton onClick={onClose} disabled={saving}>
            Cancelar
          </WinButton>
        </div>
      </div>
    </div>
  );
}
