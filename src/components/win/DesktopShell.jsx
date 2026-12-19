import MenuBar from "@/components/win/MenuBar";
import Toolbar from "@/components/win/Toolbar";
import StatusBar from "@/components/win/StatusBar";

export default function DesktopShell({ children }) {
  return (
    <div className="w2k fixed inset-0 flex flex-col bg-[#0a246a] p-[1px]">
      <div className="w2k-raised flex min-h-0 flex-1 flex-col bg-[#d4d0c8] p-[2px]">
        <div className="w2k-title flex h-[18px] shrink-0 items-center gap-1 pl-1 pr-[2px]">
          <span className="flex h-[14px] w-[14px] items-center justify-center bg-[#ffffcc] text-[9px] leading-none text-[#000080]">
            ▤
          </span>
          <span className="flex-1 truncate text-[11px] font-bold text-white">
            LABORATORIO ECZANE PHARMA S A
          </span>
          <div className="flex items-center gap-[2px]">
            <span className="w2k-btn flex h-[14px] w-[16px] items-center justify-center pb-[3px] text-[9px]">_</span>
            <span className="w2k-btn flex h-[14px] w-[16px] items-center justify-center text-[8px]">□</span>
            <span className="w2k-btn flex h-[14px] w-[16px] items-center justify-center text-[9px]">✕</span>
          </div>
        </div>

        <MenuBar />
        <Toolbar />

        <div className="w2k-sunken relative min-h-0 flex-1 overflow-hidden bg-white">
          {children}
        </div>

        <StatusBar />
      </div>
    </div>
  );
}