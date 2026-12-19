import { cn } from "@/lib/utils";

export function WinButton({ children, onClick, disabled, className, type = "button" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn("w2k-btn px-[10px] py-[3px] text-[11px] leading-[14px]", className)}
    >
      {children}
    </button>
  );
}

export function WinInput({ className, ...rest }) {
  return (
    <input
      {...rest}
      className={cn("w2k-field h-[18px] w-full px-[3px] text-[11px] leading-[16px] text-[#0000ff]", className)}
    />
  );
}

export function WinSelect({ className, children, ...rest }) {
  return (
    <select
      {...rest}
      className={cn("w2k-field h-[18px] w-full px-[1px] text-[11px] leading-[16px] text-[#000]", className)}
    >
      {children}
    </select>
  );
}

export function WinLabel({ children, className }) {
  return <span className={cn("whitespace-nowrap text-[11px] font-bold text-[#000]", className)}>{children}</span>;
}

export function WinValue({ children, className }) {
  return (
    <div className={cn("w2k-field flex h-[18px] items-center px-[3px] text-[11px] font-bold text-[#0000ff]", className)}>
      <span className="truncate">{children}</span>
    </div>
  );
}

export function WinCheckbox({ checked, onChange, label, disabled, className }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange && onChange(!checked)}
      className={cn("flex items-center gap-[5px] text-[11px] text-[#000]", disabled && "opacity-60", className)}
    >
      <span className="flex h-[13px] w-[13px] items-center justify-center border border-[#808080] bg-white text-[9px] leading-none text-[#000]">
        {checked ? "✓" : ""}
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}