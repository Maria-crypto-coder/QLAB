import { useState } from "react";
import MessageBox from "@/components/win/MessageBox";

export default function StatusBar() {
  const [message, setMessage] = useState(null);

  return (
    <>
      <div className="flex shrink-0 items-end gap-[2px] bg-[#d4d0c8] px-[2px] pt-[3px]">
        <div className="w2k-sunken h-[16px] w-[26px] bg-[#d4d0c8]" />
        <button
          type="button"
          onClick={() => setMessage("No hay impresoras configuradas en esta versión base.")}
          className="w2k-raised flex h-[17px] w-[104px] items-center justify-center bg-[#d4d0c8] text-[11px]"
        >
          Impresoras
        </button>
        <button
          type="button"
          onClick={() => setMessage("LABORATORIO ECZANE PHARMA S.A.\nDepósito activo: 24 - DEPOSITO VALIDADOS")}
          className="w2k-raised flex h-[17px] w-[104px] items-center justify-center bg-[#d4d0c8] text-[11px]"
        >
          Laboratori...
        </button>
        <div className="flex-1" />
      </div>

      {message && <MessageBox title="Sistema Softway" message={message} onClose={() => setMessage(null)} />}
    </>
  );
}