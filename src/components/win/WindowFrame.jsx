import { cn } from "@/lib/utils";

export default function WindowFrame({ title, onClose, children, className, footer }) {
  return (
    <div
      className={cn(
        "absolute inset-0 m-auto flex max-h-[calc(100%-8px)] max-w-[calc(100%-8px)] flex-col border border-[#0a0a0a] bg-[#d4d0c8] p-[3px] shadow-[2px_2px_0_0_rgba(0,0,0,0.35)]",
        className
      )}
    >
      <div className="w2k-title flex h-[18px] shrink-0 items-center gap-1 pl-1 pr-[2px]">
        <span className="flex h-[14px] w-[14px] items-center justify-center bg-[#ffffcc] text-[9px] leading-none text-[#000080]">
          ▤
        </span>
        <span className="flex-1 truncate text-[11px] font-bold text-white">{title}</span>
        <div className="flex items-center gap-[2px]">
          <span className="w2k-btn flex h-[14px] w-[16px] items-center justify-center pb-[3px] text-[9px]">_</span>
          <span className="w2k-btn flex h-[14px] w-[16px] items-center justify-center text-[8px]">□</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w2k-btn flex h-[14px] w-[16px] items-center justify-center text-[9px]"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col pt-[3px]">{children}</div>
      {footer}
    </div>
  );
}