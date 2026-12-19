import { useEffect, useState } from "react";
import { db } from "@/lib/db";
import MessageBox from "@/components/win/MessageBox";
import { WinButton } from "@/components/win/fields";
import FinalizarOrdenHeader from "@/components/produccion/FinalizarOrdenHeader";
import InsumosTable from "@/components/produccion/InsumosTable";
import SumatoriaInsumo from "@/components/produccion/SumatoriaInsumo";
import { DEPOSITOS, ahoraStr, fmtCant, fmtQty, hoyStr, lotesAgregables, problemaDeposito, problemaDescarte, problemaInsumo, problemaRinde, recalcularInsumo } from "@/lib/produccion";

export default function FinalizarOrden({ orden, onClose, onFinalized }) {
  const [insumos, setInsumos] = useState([]);
  const [lotes, setLotes] = useState([]);
  const [enSumatoria, setEnSumatoria] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [deposito, setDeposito] = useState("24");
  const [real, setReal] = useState(Number(orden.cantreal) || Number(orden.cantidad) || 0);
  const [desactivar, setDesactivar] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const leer = async () => {
      const rows = (await db.entities.InsumoOrden.filter({ orden: orden.orden })) || [];
      // El stock se lee del lote: pudo cambiar desde que se emitió la orden.
      const codigos = [...new Set(rows.map((r) => r.codigo).filter(Boolean))];
      const existentes = codigos.length
        ? await db.entities.LoteInsumo.filter({ codigo: { $in: codigos } }, { sort: "created_at" })
        : [];
      const conStock = (r) => {
        const lote = existentes.find((l) =>
          orden.reservada ? l.id === r.lote_id : l.codigo === r.codigo && l.analisis === r.analisis
        );
        // Una orden con reserva ya descontó lo requerido al emitirse; las anteriores lo descuentan al cerrar.
        const reservado = orden.reservada ? Number(r.requerida) || 0 : 0;
        return { ...r, lote_id: lote?.id, stock: (Number(lote?.existencias) || 0) + reservado };
      };
      const filas = rows
        .sort((a, b) => (a.seq || 0) - (b.seq || 0))
        .map((r) => recalcularInsumo(conStock(r), {}));
      return { filas, existentes };
    };
    leer()
      .then(({ filas, existentes }) => {
        if (!alive) return;
        setInsumos(filas);
        setLotes(existentes);
        setSelectedId(filas[0]?.id ?? null);
        setLoading(false);
      })
      .catch((e) => {
        if (alive) avisar(`No se pudieron cargar los insumos.\n\n${e.message}`);
      });
    return () => {
      alive = false;
    };
  }, [orden.orden, orden.reservada]);

  const setCampo = (id, campo, valor) => {
    if (campo === "descarte") {
      const problema = problemaDescarte(insumos.find((i) => i.id === id), valor);
      if (problema) return avisar(problema);
    }
    setInsumos((prev) => prev.map((i) => (i.id === id ? recalcularInsumo(i, { [campo]: valor }) : i)));
  };

  const limpiarAjustes = () => {
    setInsumos((prev) =>
      prev
        .filter((i) => !i.nuevo)
        .map((i) => recalcularInsumo(i, { adicional: 0, devuelta: 0, descarte: 0 }))
    );
  };

  const totalAdicional = insumos.reduce((s, i) => s + (Number(i.adicional) || 0), 0);
  const totalDevuelta = insumos.reduce((s, i) => s + (Number(i.devuelta) || 0), 0);
  const totalDescarte = insumos.reduce((s, i) => s + (Number(i.descarte) || 0), 0);

  const selected = insumos.find((i) => i.id === selectedId) || insumos[0] || null;

  const avisar = (message) => setDialog({ message, buttons: ["Aceptar"], onAction: () => setDialog(null) });

  const comprobar = () => {
    if (!desactivar) {
      const problema = insumos.map(problemaInsumo).find(Boolean) || problemaRinde(orden, insumos, real);
      if (problema) return avisar(problema);
    }
    avisar(
      `Comprobación realizada correctamente.\n\nInsumos: ${insumos.length}\nAdicional: ${fmtQty(
        totalAdicional
      )}\nDevuelta: ${fmtQty(totalDevuelta)}\nDescarte: ${fmtQty(totalDescarte)}`
    );
  };

  const aplicarSumatoria = (filas) => {
    const codigo = filas[0].codigo;
    setInsumos((prev) => {
      const pos = prev.findIndex((i) => i.codigo === codigo);
      const resto = prev.filter((i) => i.codigo !== codigo);
      return [...resto.slice(0, pos), ...filas, ...resto.slice(pos)];
    });
    setEnSumatoria(null);
  };

  const finalizar = () => {
    if (loading) return;
    if (!(real > 0)) return avisar("Ingrese la cantidad real producida.");
    const malDeposito = problemaDeposito(orden, deposito);
    if (malDeposito) return avisar(malDeposito);
    if (!desactivar) {
      const problema = insumos.map(problemaInsumo).find(Boolean) || problemaRinde(orden, insumos, real);
      if (problema) return avisar(problema);
    }
    setDialog({
      message: `¿Confirma finalizar la orden de producción N° ${orden.orden}?\n\nCantidad real: ${fmtCant(real)} ${orden.undesc}${
        insumos.length ? `\nSe descontará lo utilizado y se ingresará al stock la partida ${orden.partida}.` : ""
      }`,
      buttons: ["Sí", "No"],
      onAction: (label) => {
        setDialog(null);
        if (label === "Sí") confirmar();
      },
    });
  };

  const confirmar = async () => {
    setSaving(true);
    try {
      await db.rpc("finalizar_orden", {
        p_orden: orden.orden,
        p_cantreal: real,
        p_deposito: deposito,
        p_deposito_nombre: DEPOSITOS.find((d) => d.code === deposito)?.label || "",
        p_fecha: hoyStr(),
        p_hora: ahoraStr(),
        p_insumos: insumos
          .filter((i) => !i.nuevo || i.adicional > 0)
          .map(({ id, nuevo, lote_id, adicional, devuelta, descarte }) => ({
            ...(nuevo ? { lote_id } : { id }),
            adicional,
            devuelta,
            descarte,
          })),
        p_forzar: desactivar,
      });
    } catch (e) {
      avisar(e.message);
      return;
    } finally {
      setSaving(false);
    }
    onFinalized(orden);
  };

  return (
    <div className="fixed inset-0 z-[80] flex overflow-auto bg-black/20 p-2">
      <div className="m-auto flex w-[940px] max-w-full flex-col border border-[#0a0a0a] bg-[#d4d0c8] p-[3px] shadow-[2px_2px_0_0_rgba(0,0,0,0.35)]">
        <div className="w2k-title flex h-[18px] shrink-0 items-center gap-1 pl-1 pr-[2px]">
          <span className="flex h-[14px] w-[14px] items-center justify-center bg-[#ffffcc] text-[9px] leading-none text-[#000080]">
            ▤
          </span>
          <span className="flex-1 truncate text-[11px] font-bold text-white">Finalizar Orden de producción</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w2k-btn flex h-[14px] w-[16px] items-center justify-center text-[9px]"
          >
            ✕
          </button>
        </div>

        <FinalizarOrdenHeader
          orden={orden}
          cantReal={real}
          onCantReal={setReal}
          desactivar={desactivar}
          onDesactivar={setDesactivar}
          deposito={deposito}
          onDeposito={setDeposito}
          onFinalizar={finalizar}
          onCancelar={onClose}
          saving={saving}
        />

        <div className="mt-[8px] flex items-center gap-2 bg-[#00ffff] px-[4px] py-[1px]">
          <span className="truncate text-[11px] font-bold">
            {selected ? `${selected.insumo},    Análisis: ${selected.analisis}` : orden.ficha}
          </span>
          <div className="ml-auto flex shrink-0 items-center gap-[2px]">
            <WinButton onClick={comprobar}>Comprobar</WinButton>
            <WinButton onClick={() => selected && setEnSumatoria(selected)} className="w-[24px] px-0">
              Σ
            </WinButton>
            <WinButton onClick={limpiarAjustes} className="w-[24px] px-0">
              ✕
            </WinButton>
          </div>
        </div>

        <div className="flex h-[200px] min-h-0 flex-col px-[2px] pb-[2px]">
          <InsumosTable
            insumos={insumos}
            onCampo={setCampo}
            selectedId={selectedId}
            onSelect={setSelectedId}
            loading={loading}
          />
        </div>
      </div>

      {enSumatoria && (
        <SumatoriaInsumo
          filas={insumos.filter((i) => i.codigo === enSumatoria.codigo)}
          lotes={lotesAgregables(enSumatoria, lotes)}
          onClose={() => setEnSumatoria(null)}
          onAceptar={aplicarSumatoria}
        />
      )}

      {dialog && (
        <MessageBox
          title="Sistema Softway"
          message={dialog.message}
          buttons={dialog.buttons}
          onClose={() => setDialog(null)}
          onAction={dialog.onAction}
        />
      )}
    </div>
  );
}