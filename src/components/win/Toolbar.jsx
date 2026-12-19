import { useState } from "react";
import {
  FileText,
  FolderOpen,
  Save,
  Printer,
  Scissors,
  Copy,
  ClipboardPaste,
  Undo2,
  Redo2,
  Lightbulb,
  HelpCircle,
} from "lucide-react";
import MessageBox from "@/components/win/MessageBox";

const ICON = 14;

function ToolButton({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="w2k-btn flex h-[22px] w-[23px] items-center justify-center text-[#000]"
    >
      <Icon size={ICON} strokeWidth={1.6} />
    </button>
  );
}

function Sep() {
  return <div className="mx-[3px] h-[19px] w-[2px] border-l border-l-[#808080] border-r border-r-white" />;
}

export default function Toolbar() {
  const [message, setMessage] = useState(null);

  const noDisp = (label) => setMessage(`La función "${label}" no está disponible en esta versión base.`);
  // Único punto de entrada a producción, para esta versión de práctica: el menú "Producción".
  const soloMenu = () => setMessage('Use el menú "Producción" para abrir Emisión o Administrador de Ordenes.');

  return (
    <>
      <div className="flex shrink-0 items-center gap-[2px] bg-[#d4d0c8] px-[3px] py-[2px]">
        <ToolButton icon={FileText} label="Nuevo" onClick={soloMenu} />
        <ToolButton icon={FolderOpen} label="Abrir" onClick={soloMenu} />
        <ToolButton icon={Save} label="Guardar" onClick={() => noDisp("Guardar")} />
        <Sep />
        <ToolButton
          icon={Printer}
          label="Imprimir"
          onClick={() => window.dispatchEvent(new CustomEvent("produccion:imprimir"))}
        />
        <Sep />
        <ToolButton icon={Scissors} label="Cortar" onClick={() => noDisp("Cortar")} />
        <ToolButton icon={Copy} label="Copiar" onClick={() => noDisp("Copiar")} />
        <ToolButton icon={ClipboardPaste} label="Pegar" onClick={() => noDisp("Pegar")} />
        <ToolButton
          icon={HelpCircle}
          label="Ayuda"
          onClick={() => setMessage("GestorPro Producción\nSistema de gestión de órdenes de producción.")}
        />
        <Sep />
        <ToolButton icon={Undo2} label="Deshacer" onClick={() => noDisp("Deshacer")} />
        <ToolButton icon={Redo2} label="Rehacer" onClick={() => noDisp("Rehacer")} />
        <Sep />
        <ToolButton icon={Lightbulb} label="Sugerencia" onClick={() => noDisp("Sugerencia")} />
        <div className="flex-1" />
        <div className="w2k-groove h-[19px] w-[3px] bg-[#d4d0c8]" />
        <button
          type="button"
          title="Ayuda"
          aria-label="Ayuda"
          onClick={() => setMessage("GestorPro Producción\nSistema de gestión de órdenes de producción.")}
          className="w2k-btn flex h-[22px] w-[23px] items-center justify-center"
        >
          <span className="text-[12px] font-bold leading-none">?</span>
        </button>
      </div>

      {message && <MessageBox title="Sistema Softway" message={message} onClose={() => setMessage(null)} />}
    </>
  );
}