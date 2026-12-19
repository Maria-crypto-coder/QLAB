import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { fmtQty } from "@/lib/produccion";

export default function ProductoSelect({ productos, value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = productos.find((p) => p.id === value) || null;

  useEffect(() => {
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const codigo = (p) => p.codigo || p.insumos?.[0]?.codigo || "";

  return (
    <div ref={ref} className="relative">
      <div className="flex items-stretch">
        <div className="w2k-field flex h-[18px] min-w-0 flex-1 items-center !bg-[#0a246a] px-[2px] text-[11px] font-bold !text-white">
          <span className="truncate">{selected?.nombre || ""}</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Desplegar productos"
          className="w2k-btn flex h-[18px] w-[18px] shrink-0 items-center justify-center text-[8px]"
        >
          ▼
        </button>
      </div>

      {open && (
        <div className="w2k-sunken w2k-scroll absolute left-0 top-full z-50 max-h-[280px] w-[620px] max-w-[90vw] overflow-auto bg-white">
          {productos.map((p) => {
            const sel = p.id === value;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onChange(p.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center text-left text-[11px]",
                  sel ? "bg-[#0a246a] text-white" : "bg-white text-black hover:bg-[#cfe3ff]"
                )}
              >
                <span className="flex-1 truncate px-[3px] py-[1px]">{p.nombre}</span>
                <span className="w-[56px] shrink-0 border-l border-l-[#c8c8c8] px-[4px] py-[1px] text-right">
                  {fmtQty(p.cantidad ?? 1)}
                </span>
                <span className="w-[88px] shrink-0 border-l border-l-[#c8c8c8] px-[4px] py-[1px]">{codigo(p)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}