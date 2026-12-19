import { cn } from "@/lib/utils";

export default function MessageBox({ title = "Sistema Softway", message, buttons = ["Aceptar"], onClose, onAction, className }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center">
      <div
        className={cn(
          "w-[360px] border border-[#0a0a0a] bg-[#d4d0c8] p-[3px] shadow-[2px_2px_0_0_rgba(0,0,0,0.35)]",
          className
        )}
      >
        <div className="w2k-title flex h-[18px] items-center pl-1 pr-[2px]">
          <span className="flex-1 truncate text-[11px] font-bold text-white">{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w2k-btn flex h-[14px] w-[16px] items-center justify-center text-[9px]"
          >
            ✕
          </button>
        </div>

        <div className="flex items-start gap-3 px-4 py-5">
          <span className="mt-[1px] flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#000080] text-[15px] font-bold text-white">
            !
          </span>
          <p className="flex-1 whitespace-pre-line text-[11px] leading-[16px] text-[#000]">{message}</p>
        </div>

        <div className="flex justify-center gap-2 pb-3">
          {buttons.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (onAction) onAction(label);
                else onClose();
              }}
              className="w2k-btn min-w-[74px] px-3 py-[3px] text-[11px]"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}