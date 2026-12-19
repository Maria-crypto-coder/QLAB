import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/AuthContext";
import MessageBox from "@/components/win/MessageBox";
import { cn } from "@/lib/utils";

const NO_DISP = "no está disponible en esta versión base.";

const NOTA_SOLO_PRODUCCION = "Disponible en el menú Producción, en esta versión de práctica.";

const MENUS = [
  {
    label: "Stock",
    items: [
      { label: "Lotes de insumos...", disabled: true, glyph: "window" },
      { label: "Movimientos de stock...", glyph: "chart", message: `El informe de movimientos de stock ${NO_DISP}` },
      { separator: true },
      { label: "Actualizar existencias...", disabled: true, glyph: "check" },
    ],
  },
  {
    label: "Fichas",
    items: [
      { label: "Administrador de Masters", disabled: true, glyph: "masters" },
      { label: "Emisión de Ordenes", glyph: "check", message: NOTA_SOLO_PRODUCCION },
      { label: "Lotes de insumos...", disabled: true, glyph: "window" },
    ],
  },
  {
    label: "Producción",
    items: [
      { label: "Administrador de Masters", disabled: true, glyph: "masters" },
      { label: "Emisión de Ordenes", glyph: "check", to: "/emision-ordenes" },
      { label: "Administrador de Ordenes", glyph: "window", to: "/administrador-ordenes" },
      { label: "Liberación de Ordenes...", disabled: true, glyph: "check" },
      { separator: true },
      { label: "Informe de consumos", glyph: "chart", message: `El informe de consumos ${NO_DISP}` },
      { label: "Informe de producción", glyph: "chart", message: `El informe de producción ${NO_DISP}` },
      { label: "Movimientos de productos validados...", disabled: true, glyph: "chart" },
      { separator: true },
      { label: "Simulación...", disabled: true, glyph: "sim" },
      { label: "Simulación de Ordenes", disabled: true, glyph: "sim" },
    ],
  },
  {
    label: "Compras",
    items: [
      { label: "Órdenes de compra...", glyph: "window", message: `El módulo de compras ${NO_DISP}` },
      { label: "Proveedores...", glyph: "window", message: `El módulo de proveedores ${NO_DISP}` },
    ],
  },
  {
    label: "Parámetros",
    items: [
      { label: "Depósitos...", glyph: "window", message: `La configuración de depósitos ${NO_DISP}` },
      { label: "Usuarios...", glyph: "window", message: `La configuración de usuarios ${NO_DISP}` },
    ],
  },
  {
    label: "Edición",
    items: [
      { label: "Cortar", disabled: true, glyph: "check" },
      { label: "Copiar", disabled: true, glyph: "check" },
      { label: "Pegar", disabled: true, glyph: "check" },
    ],
  },
  {
    label: "Ayuda",
    items: [
      {
        label: "Acerca de...",
        glyph: "check",
        message: "GestorPro Producción\nSistema de gestión de órdenes de producción.",
      },
    ],
  },
  { label: "Salir", action: "exit" },
];

function Glyph({ type }) {
  if (type === "check") {
    return (
      <span className="flex h-[13px] w-[13px] shrink-0 items-center justify-center border border-[#808080] bg-white text-[9px] leading-none">
        ✓
      </span>
    );
  }
  if (type === "window") {
    return (
      <span className="flex h-[13px] w-[13px] shrink-0 items-center justify-center border border-[#808080] bg-white">
        <span className="h-[6px] w-[7px] border border-[#000080] bg-[#a6caf0]" />
      </span>
    );
  }
  if (type === "chart") {
    return (
      <span className="flex h-[13px] w-[13px] shrink-0 items-end justify-center gap-[1px] border border-[#808080] bg-white pb-[1px]">
        <span className="h-[3px] w-[2px] bg-[#000080]" />
        <span className="h-[5px] w-[2px] bg-[#000080]" />
        <span className="h-[8px] w-[2px] bg-[#000080]" />
      </span>
    );
  }
  return <span className="h-[13px] w-[13px] shrink-0 border border-[#a0a0a0] bg-[#e8e8e8]" />;
}

export default function MenuBar() {
  const [openIdx, setOpenIdx] = useState(null);
  const [message, setMessage] = useState(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const barRef = useRef(null);
  const navigate = useNavigate();
  const { logout } = useAuth();

  useEffect(() => {
    const onDown = (e) => {
      if (barRef.current && !barRef.current.contains(e.target)) setOpenIdx(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const pick = (item) => {
    setOpenIdx(null);
    if (item.to) {
      navigate({ to: item.to });
      return;
    }
    if (item.message) setMessage(item.message);
  };

  return (
    <>
      <div
        ref={barRef}
        className="flex shrink-0 items-stretch border-b border-b-[#808080] bg-[#d4d0c8] px-[2px] py-[1px]"
      >
        {MENUS.map((menu, idx) => {
          const abierto = openIdx === idx;
          return (
            <div
              key={menu.label}
              className="relative"
              onMouseEnter={() => {
                if (openIdx !== null && !menu.action) setOpenIdx(idx);
              }}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={abierto}
                onClick={() => {
                  if (menu.action === "exit") {
                    setOpenIdx(null);
                    setConfirmExit(true);
                    return;
                  }
                  setOpenIdx(abierto ? null : idx);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" && !menu.action) {
                    e.preventDefault();
                    setOpenIdx(idx);
                  }
                  if (e.key === "Escape") setOpenIdx(null);
                }}
                className={cn(
                  "px-[7px] py-[2px] text-[11px] leading-[15px]",
                  abierto ? "bg-[#0a246a] text-white" : "text-[#000] hover:bg-[#0a246a] hover:text-white"
                )}
              >
                {menu.label}
              </button>

              {abierto && menu.items && (
                <div
                  role="menu"
                  className="w2k-raised absolute left-0 top-full z-40 w-[248px] bg-[#d4d0c8] p-[2px]"
                >
                  {menu.items.map((item, i) =>
                    item.separator ? (
                      <div
                        key={`sep-${i}`}
                        className="my-[3px] h-[2px] border-t border-t-[#808080] border-b border-b-white"
                      />
                    ) : (
                      <button
                        key={item.label}
                        type="button"
                        role="menuitem"
                        disabled={item.disabled}
                        onClick={() => pick(item)}
                        className={cn(
                          "flex w-full items-center gap-[6px] px-[4px] py-[2px] text-left text-[11px]",
                          item.disabled
                            ? "w2k-menu-disabled cursor-default"
                            : "hover:bg-[#0a246a] hover:text-white"
                        )}
                      >
                        <Glyph type={item.glyph} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {message && <MessageBox title="Sistema Softway" message={message} onClose={() => setMessage(null)} />}

      {confirmExit && (
        <MessageBox
          title="Sistema Softway"
          message="¿Desea salir del sistema?"
          icon="question"
          buttons={["Sí", "No"]}
          onClose={() => setConfirmExit(false)}
          onAction={(label) => {
            setConfirmExit(false);
            if (label === "Sí") logout();
          }}
        />
      )}
    </>
  );
}