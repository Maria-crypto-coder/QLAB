export const DEPOSITOS = [
  { code: "24", label: "DEPOSITO VALIDADOS" },
  { code: "45", label: "MATERIALES TERCEROS" },
  { code: "23", label: "PRODUCCION MEDICINAL (ROTULOS)" },
  { code: "18", label: "PT CENTRAL CUARENTENA MEDICINAL" },
  { code: "42", label: "PT CUARENTENA SEGREGADOS" },
  { code: "39", label: "SEMI CUARENTENA SEGREGADOS" },
  { code: "12", label: "SEMIELABORADO GRANEL CUARENTENA MEDICINA" },
];

export const DEPOSITO_DESCARTES = "DESCARTES DE DP Y MP/ME VENCIDO MEDICINAL";

export function fmtQty(n) {
  const v = Number(n);
  return (Number.isFinite(v) ? v : 0).toFixed(3);
}

const TOLERANCIA = 0.00001;
const redondear = (n) => Math.round((Number(n) || 0) * 1e6) / 1e6;

// Para mensajes: sin ceros decimales de más.
export function fmtCant(n) {
  return String(redondear(n));
}

// El último punto o coma es el decimal, como muestra el sistema: "5482.000" es cinco mil cuatrocientos
// ochenta y dos, y "40.000" es cuarenta.
export function parseCantidad(raw) {
  const s = String(raw ?? "").trim().replace(/,/g, ".");
  return Number(s.replace(/\.(?=.*\.)/g, "")) || 0;
}

const claveVto = (vto) => {
  const [mes, anio] = String(vto || "").split("/");
  return anio ? `${anio}${mes.padStart(2, "0")}` : "999999";
};

// Primero lo que vence antes; a igual vencimiento, lo que ingresó antes.
export function ordenarLotes(lotes) {
  return [...lotes].sort(
    (a, b) =>
      claveVto(a.vto).localeCompare(claveVto(b.vto)) ||
      String(a.created_at || "").localeCompare(String(b.created_at || ""))
  );
}

function asignarLotes(lotes, cantidad) {
  let restante = redondear(cantidad);
  const asignados = [];
  for (const l of lotes) {
    const toma = Math.min(Number(l.existencias) || 0, restante);
    if (toma <= 0) continue;
    asignados.push({ ...l, cantidad: redondear(toma) });
    restante = redondear(restante - toma);
  }
  return asignados;
}

// Cuánto se puede producir con `stock` de un insumo según su fórmula (factor = insumo por unidad).
export function maximoTeorico(stock, factor, unidad) {
  if (!(factor > 0)) return Infinity;
  const max = stock / factor + 1e-6;
  return unidad === "UNIDADES" ? Math.floor(max) : Math.floor(max * 1000) / 1000;
}

// Resuelve la fórmula del producto contra los lotes disponibles. Los semielaborados (tipo "S") salen de
// un único lote, el que cerró la etapa anterior, y todos los de una orden son de la misma partida; los
// demás insumos pueden repartirse entre varios lotes.
export function resolverComposicion({ producto, cantidad, lotesInfo, lotesSel = {}, ediciones = {}, ajustes = {} }) {
  let partidaSemi = null;
  return (producto?.insumos || []).map((ins, idx) => {
    const ed = ediciones[ins.codigo] || {};
    const factor = Number(ins.factor) || 0;
    const esSemi = ins.tipo === "S";
    const conStock = ordenarLotes((lotesInfo?.[ins.codigo] || []).filter((l) => Number(l.existencias) > 0));

    // El análisis lo elige quien emite: con la sumatoria (ids) o escribiendo el número (ed.analisis).
    const escrito = ed.analisis?.trim();
    const elegidos =
      escrito !== undefined
        ? conStock.filter((l) => l.analisis === escrito)
        : (lotesSel[ins.codigo] || []).map((id) => conStock.find((l) => l.id === id)).filter(Boolean);
    const usables = esSemi ? elegidos.slice(0, 1) : elegidos;
    const lote = usables[0] || null;

    const teorica = redondear(cantidad * factor);
    const requerida = ed.requerida !== undefined ? parseCantidad(ed.requerida) : teorica;
    const ajuste = parseCantidad(ajustes[ins.codigo]);
    const total = redondear(requerida + ajuste);
    // Sin análisis elegido se muestra todo lo que hay del insumo.
    const stock = redondear((lote ? usables : conStock).reduce((s, l) => s + (Number(l.existencias) || 0), 0));

    let problema = null;
    if (lotesInfo) {
      if (!conStock.length) {
        problema = esSemi
          ? `No hay análisis de "${ins.insumo}". Primero debe cerrar la orden de esa etapa.`
          : `No hay análisis de "${ins.insumo}". Depósito debe cargarlo en Lotes de insumos.`;
      } else if (!lote) {
        problema = escrito
          ? `No hay stock de "${ins.insumo}" con el análisis "${escrito}".`
          : `Falta seleccionar el análisis de "${ins.insumo}". Párese en el insumo y elíjalo con el botón Σ.`;
      } else if (esSemi && partidaSemi !== null && lote.partida !== partidaSemi) {
        problema = `No hay "${ins.insumo}" cerrado para la partida ${partidaSemi} (el lote disponible es de la partida ${lote.partida}).`;
      } else if (total > stock + TOLERANCIA) {
        const max = maximoTeorico(stock, factor, producto.unidad);
        problema =
          `No hay suficiente "${ins.insumo}"${esSemi ? ` en la partida ${lote.partida}` : ""}.\n\n` +
          `Necesita: ${fmtCant(total)} ${ins.um}\nHay: ${fmtCant(stock)} ${ins.um}\nFaltan: ${fmtCant(total - stock)} ${ins.um}` +
          (Number.isFinite(max) ? `\n\nMáximo que puede producir: ${fmtCant(max)} ${producto.unidad}.` : "");
      } else if (esSemi && total < teorica - TOLERANCIA) {
        problema = `La cantidad de "${ins.insumo}" no puede ser menor a la teórica de la fórmula (${fmtCant(teorica)} ${ins.um}).`;
      } else if (esSemi && total > teorica + TOLERANCIA) {
        problema =
          `La fórmula requiere ${fmtCant(teorica)} ${ins.um} de "${ins.insumo}" y se cargaron ${fmtCant(total)}.\n\n` +
          "Si al producir usa más, cárguelo en Adicional al finalizar la orden.";
      } else if (!(total > 0)) {
        problema = `La cantidad requerida de "${ins.insumo}" debe ser mayor a cero.`;
      }
    }
    if (esSemi && partidaSemi === null && lote) partidaSemi = lote.partida;

    const analisis = ed.analisis ?? lote?.analisis ?? "";
    const vencimiento = ed.vto ?? lote?.vto ?? "";
    return {
      ...ins,
      idx,
      factor,
      esSemi,
      lote,
      // Al abrir la sumatoria se propone el lote de la misma partida que el semielaborado ya elegido.
      sugerido: lote || conStock.find((l) => esSemi && l.partida === partidaSemi) || conStock[0] || null,
      sinAnalisis: Boolean(lotesInfo) && !conStock.length,
      dp: lote?.dp || ins.dp,
      asignados: asignarLotes(usables, total),
      analisis,
      analisisRaw: analisis,
      vencimiento,
      vtoRaw: vencimiento,
      teorica,
      requerida,
      ajuste,
      utilizada: 0,
      stock,
      diferencia: stock - total,
      problema,
    };
  });
}

// Práctica: un semielaborado en el 39 todavía no fue aprobado por Control de Calidad. El primer intento
// de usarlo se rechaza; `avisados` recuerda los lotes ya rechazados para permitir el segundo.
export function problemaCalidad(composicion, avisados) {
  const sinAprobar = composicion.filter((c) => c.esSemi && c.lote?.dp === "39" && !avisados.has(c.lote.id));
  if (!sinAprobar.length) return null;
  sinAprobar.forEach((c) => avisados.add(c.lote.id));
  return (
    "No se puede emitir la orden: Control de Calidad todavía no aprobó:\n\n" +
    sinAprobar.map((c) => `- ${c.insumo}, partida ${c.lote.partida}`).join("\n") +
    "\n\nEstá en el depósito 39 (SEMI CUARENTENA SEGREGADOS). Para emitir, Control de Calidad debe aprobarlo " +
    "y pasarlo al 24 (DEPOSITO VALIDADOS)."
  );
}

// Al cerrar: cada producto tiene un único depósito donde se guarda.
export function problemaDeposito(orden, deposito) {
  if (!orden.depcierre || orden.depcierre === deposito) return null;
  const nombre = (code) => `${code} - ${DEPOSITOS.find((d) => d.code === code)?.label || ""}`;
  return (
    `La partida ${orden.partida} de "${orden.ficha}" no se guarda en el depósito ${nombre(deposito)}.\n\n` +
    `Corresponde guardarla en el depósito ${nombre(orden.depcierre)}.`
  );
}

// Al cerrar: lo producido no puede superar lo que permite el semielaborado utilizado.
export function problemaRinde(orden, insumos, cantReal) {
  if (!orden.reservada) return null;
  for (const i of insumos) {
    const factor = Number(i.factor) || 0;
    const necesita = redondear(cantReal * factor);
    // El semielaborado puede venir de más de un análisis: cuenta el total.
    const usado = insumos.filter((x) => x.codigo === i.codigo).reduce((s, x) => s + (Number(x.utilizada) || 0), 0);
    if (i.tipo !== "S" || necesita <= usado + TOLERANCIA) continue;
    return (
      `No hay suficiente "${i.insumo}" para ${fmtCant(cantReal)} ${orden.undesc}.\n\n` +
      `Necesita: ${fmtCant(necesita)} ${i.um}\nUtilizado: ${fmtCant(usado)} ${i.um}\n\n` +
      `Máximo: ${fmtCant(maximoTeorico(usado, factor, orden.undesc))} ${orden.undesc}. ` +
      `Si usó más, cárguelo en Adicional.`
    );
  }
  return null;
}

export function hoyStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function ahoraStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
}

// `stock` es lo que había en el lote antes de esta orden; `disponible`, lo que queda después de lo que
// la orden tomó (requerida + adicional), lo que devuelve y lo que de eso se descarta.
export function recalcularInsumo(row, cambios) {
  const requerida = Number(row.requerida) || 0;
  const stock = Number(row.stock) || 0;
  let adicional = Math.max(Number(cambios.adicional ?? row.adicional) || 0, 0);
  let devuelta = Math.min(Math.max(Number(cambios.devuelta ?? row.devuelta) || 0, 0), requerida + adicional);
  let descarte = Math.min(Math.max(Number(cambios.descarte ?? row.descarte) || 0, 0), devuelta);
  return {
    ...row,
    adicional,
    devuelta,
    descarte,
    utilizada: requerida + adicional - devuelta,
    disponible: redondear(stock - requerida - adicional + devuelta - descarte),
  };
}

// Traduce lo que pasó en planta (cuánto se usó y cuánto se descartó) a los movimientos del sistema: lo
// no usado se devuelve, y lo descartado siempre sale de lo devuelto.
export function ajustarPorUso(row, utilizada, descarte) {
  const requerida = Number(row.requerida) || 0;
  const uso = Math.max(Number(utilizada) || 0, 0);
  const desc = Math.max(Number(descarte) || 0, 0);
  const devuelta = redondear(Math.max(desc, requerida - uso));
  const adicional = redondear(uso + devuelta - requerida);
  return recalcularInsumo(row, { adicional, devuelta, descarte: desc });
}

// Fila para un análisis que no estaba en la orden y se agrega al cerrarla.
export function filaDeLote(base, lote) {
  return {
    id: `nuevo-${lote.id}`,
    nuevo: true,
    lote_id: lote.id,
    codigo: base.codigo,
    insumo: base.insumo,
    um: base.um,
    tipo: base.tipo,
    factor: base.factor,
    analisis: lote.analisis,
    partida: lote.partida,
    vto: lote.vto,
    dp: lote.dp,
    stock: Number(lote.existencias) || 0,
    teorica: 0,
    ajuste: 0,
    requerida: 0,
  };
}

// Análisis que se pueden agregar a un insumo. Un semielaborado solo admite la misma partida, ya aprobada.
export function lotesAgregables(base, lotes) {
  return ordenarLotes(
    lotes.filter(
      (l) =>
        l.codigo === base.codigo &&
        Number(l.existencias) > 0 &&
        (base.tipo !== "S" || (l.partida === base.partida && l.dp !== "39"))
    )
  );
}

// Solo se descarta lo que antes se devolvió al sistema.
export function problemaDescarte(row, descarte) {
  const devuelta = Number(row.devuelta) || 0;
  if (descarte <= devuelta) return null;
  return (
    `Para descartar "${row.insumo}" primero debe devolverlo al sistema.\n\n` +
    `Descarte: ${fmtQty(descarte)}\nDevuelta: ${fmtQty(devuelta)}\n\n` +
    "Cargue primero la cantidad en Devuelta y después en Descarte."
  );
}

export function problemaInsumo(row) {
  const requerida = Number(row.requerida) || 0;
  const adicional = Number(row.adicional) || 0;
  const devuelta = Number(row.devuelta) || 0;
  const descarte = Number(row.descarte) || 0;
  const stock = Number(row.stock) || 0;
  if (requerida > stock + TOLERANCIA) {
    return `No hay suficiente "${row.insumo}": la orden requiere ${fmtQty(requerida)} y hay ${fmtQty(stock)}.`;
  }
  if (adicional > stock - requerida + TOLERANCIA) {
    return `El adicional de "${row.insumo}" supera el stock disponible (${fmtQty(stock - requerida)}).`;
  }
  if (devuelta > requerida + adicional) {
    return `La devolución de "${row.insumo}" supera la cantidad requerida.`;
  }
  if (descarte > devuelta) {
    return problemaDescarte(row, descarte);
  }
  return null;
}

const qty = (key) => ({ key, label: key.charAt(0).toUpperCase() + key.slice(1), align: "right", render: (r) => fmtQty(r[key]) });

export function columnasOrden(variant = "emision") {
  const base = [
    { key: "orden", label: "Orden", width: 60, align: "right" },
    { key: "fecemi", label: "FecEmi", width: 80 },
    { key: "ficha", label: "Ficha", width: variant === "emision" ? 320 : 280 },
    { key: "undesc", label: "Undesc", width: 74 },
    qty("cantidad"),
    { key: "cantreal", label: "Cantreal", width: 90, align: "right", render: (r) => (r.cantreal ? fmtQty(r.cantreal) : "") },
    { key: "mnaavto", label: "Mnaavto", width: 80 },
    { key: "partida", label: "Partida", width: 80 },
    { key: "fcierre", label: "Fcierre", width: 80, render: (r) => r.fcierre || "/  /" },
    { key: "depdest", label: "Depdest", width: 60, align: "right" },
  ];

  if (variant === "emision") return base;

  return [
    ...base,
    { key: "hora", label: "Hora", width: 56 },
    { key: "observ", label: "Observ", width: 80 },
    { key: "codart", label: "Codart", width: 96 },
    { key: "desestiba", label: "Desestiba", width: 84, render: (r) => r.desestiba || "/  /" },
    { key: "desestibau", label: "Desestibau", width: 140, render: (r) => r.desestibau || "/  /" },
  ];
}