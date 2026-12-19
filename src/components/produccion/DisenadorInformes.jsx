import {
  FileText,
  FolderOpen,
  Save,
  Scissors,
  Copy,
  ClipboardPaste,
  HelpCircle,
  Undo2,
  Redo2,
  Lightbulb,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Printer,
} from "lucide-react";
import ReporteOrden from "@/components/produccion/ReporteOrden";

const MENUS = ["Stock", "Fichas", "Producción", "Compras", "Parámetros", "Edición", "Ayuda", "Salir"];

function IconBtn({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="w2k-btn flex h-[22px] w-[23px] items-center justify-center"
    >
      <Icon size={14} strokeWidth={1.6} />
    </button>
  );
}

function Sep() {
  return <div className="mx-[3px] h-[19px] w-[2px] border-l border-l-[#808080] border-r border-r-white" />;
}

export default function DisenadorInformes({ orden, insumos, loading, onClose }) {
  const imprimir = () => window.print();

  return (
    <div className="w2k fixed inset-0 z-[70] flex flex-col bg-[#0a246a] p-[1px]">
      <div className="w2k-raised flex min-h-0 flex-1 flex-col bg-[#d4d0c8] p-[2px]">
        <div className="w2k-title flex h-[18px] shrink-0 items-center gap-1 pl-1 pr-[2px]">
          <span className="flex h-[14px] w-[14px] items-center justify-center bg-[#ffffcc] text-[9px] leading-none text-[#000080]">
            ▤
          </span>
          <span className="flex-1 truncate text-[11px] font-bold text-white">
            Diseñador de informes - pSOrdenJ.prx - Página 1 - LABORATORIO ECZANE PHARMA S A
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

        <div className="flex shrink-0 items-center gap-[1px] bg-[#d4d0c8] px-[2px] py-[1px]">
          {MENUS.map((m) => (
            <span key={m} className="px-[7px] py-[2px] text-[11px] hover:bg-[#0a246a] hover:text-white">
              {m}
            </span>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-[2px] bg-[#d4d0c8] px-[3px] py-[2px]">
          <IconBtn icon={FileText} label="Nuevo" />
          <IconBtn icon={FolderOpen} label="Abrir" />
          <IconBtn icon={Save} label="Guardar" />
          <Sep />
          <IconBtn icon={Scissors} label="Cortar" />
          <IconBtn icon={Copy} label="Copiar" />
          <IconBtn icon={ClipboardPaste} label="Pegar" />
          <IconBtn icon={HelpCircle} label="Ayuda" />
          <Sep />
          <IconBtn icon={Undo2} label="Deshacer" />
          <IconBtn icon={Redo2} label="Rehacer" />
          <Sep />
          <IconBtn icon={Lightbulb} label="Sugerencia" />
          <Sep />
          <IconBtn icon={ChevronsLeft} label="Primera página" />
          <IconBtn icon={ChevronLeft} label="Página anterior" />
          <IconBtn icon={ChevronRight} label="Página siguiente" />
          <IconBtn icon={ChevronsRight} label="Última página" />
          <select className="w2k-field h-[20px] w-[64px] px-[2px] text-[11px]">
            <option>100%</option>
          </select>
          <Sep />
          <IconBtn icon={Printer} label="Imprimir" onClick={imprimir} />
          <button type="button" onClick={imprimir} className="w2k-btn ml-auto px-[10px] py-[3px] text-[11px]">
            Imprimir
          </button>
        </div>

        <div className="print-scroll min-h-0 flex-1 overflow-auto bg-[#808080] p-[18px]">
          {loading ? (
            <div className="text-[11px] text-white">Cargando informe...</div>
          ) : (
            <div className="mx-auto w-fit">
              <ReporteOrden orden={orden} insumos={insumos} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}