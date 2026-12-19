import { useLayoutEffect, useRef, useState } from "react";
import { fmtQty, parseCantidad } from "@/lib/produccion";

const CERO = fmtQty(0);

// Campo de cantidad, siempre con tres decimales (5482.000). Al entrar queda todo seleccionado, así que lo
// que se escribe reemplaza lo que había; si se borra todo vuelve a 0.000, y al salir se completa el
// formato. onChange recibe el número: mientras se escribe o, con `alSalir`, recién al dejar el campo.
export default function NumInput({ value, onChange, alSalir = false, className, ...rest }) {
  const ref = useRef(null);
  const [texto, setTexto] = useState(null); // null = no se está editando
  const [vaciado, setVaciado] = useState(0);

  useLayoutEffect(() => {
    if (vaciado) ref.current?.select();
  }, [vaciado]);

  const cambiar = (e) => {
    const limpio = e.target.value.replace(/[^\d.,]/g, "");
    if (!limpio) setVaciado((n) => n + 1);
    setTexto(limpio || CERO);
    if (!alSalir) onChange(parseCantidad(limpio));
  };

  const salir = () => {
    if (texto === null) return;
    setTexto(null);
    const numero = parseCantidad(texto);
    if (alSalir && numero !== Number(value)) onChange(numero);
  };

  return (
    <input
      {...rest}
      ref={ref}
      inputMode="decimal"
      value={texto ?? fmtQty(value)}
      onChange={cambiar}
      onFocus={(e) => e.target.select()}
      onMouseDown={(e) => {
        // Un clic no debe dejar el cursor delante del cero: selecciona todo.
        if (document.activeElement === e.currentTarget && texto !== null && texto !== CERO) return;
        e.preventDefault();
        e.currentTarget.focus();
        e.currentTarget.select();
      }}
      onBlur={salir}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      className={className}
    />
  );
}
