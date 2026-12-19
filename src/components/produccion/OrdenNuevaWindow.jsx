import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { db } from "@/lib/db";
import WindowFrame from "@/components/win/WindowFrame";
import MessageBox from "@/components/win/MessageBox";
import NumInput from "@/components/win/NumInput";
import { WinButton, WinSelect } from "@/components/win/fields";
import ProductoSelect from "@/components/produccion/ProductoSelect";
import ComposicionGrid from "@/components/produccion/ComposicionGrid";
import InfoAdicional from "@/components/produccion/InfoAdicional";
import RegistrosSeleccionados from "@/components/produccion/RegistrosSeleccionados";
import { fmtCant, hoyStr, maximoTeorico, problemaCalidad, resolverComposicion } from "@/lib/produccion";

const CAMPO = "w2k-field h-[18px] w-full px-[2px] text-[11px] font-bold text-[#0000ff]";
const CAMPO_NEGRO = "w2k-field h-[18px] w-full px-[2px] text-[11px] font-bold text-[#000]";
const ETIQUETA = "mb-[1px] block whitespace-nowrap text-[11px] font-bold";
const SEPARADOR = "my-[5px] h-px shrink-0 bg-[#c8c4bc]";

// Fuera del componente: si cierran y vuelven a abrir la ventana, sigue contando como segundo intento.
const lotesAvisados = new Set();

export default function OrdenNuevaWindow() {
  const navigate = useNavigate();
  const [productos, setProductos] = useState([]);
  const [numero, setNumero] = useState("");
  const [fecha] = useState(hoyStr());
  const [productoId, setProductoId] = useState("");
  const [cant, setCant] = useState(1000);
  const [partidaEd, setPartidaEd] = useState(null);
  const [vencimientoEd, setVencimientoEd] = useState(null);
  const [ajusteVal, setAjusteVal] = useState("MANUAL");
  const [fabricante, setFabricante] = useState("LABORATORIO ECZANE PHARMA S.A.");
  const [selIdx, setSelIdx] = useState(0);
  const [ajustes, setAjustes] = useState({});
  const [lotesSel, setLotesSel] = useState({});
  const [lotesInfo, setLotesInfo] = useState(null);
  const [ediciones, setEdiciones] = useState({});
  const [registros, setRegistros] = useState(null);
  const [message, setMessage] = useState(null);
  const [guardada, setGuardada] = useState(false);
  const [saving, setSaving] = useState(false);

  const setCampo = (codigo, campo, valor) =>
    setEdiciones((prev) => ({ ...prev, [codigo]: { ...(prev[codigo] || {}), [campo]: valor } }));

  const cargar = async () => {
    let prods, page;
    try {
      [prods, page] = await Promise.all([
        db.entities.ProductoMaster.list({ sort: "nombre", limit: 200 }),
        db.entities.OrdenProduccion.list({ sort: "-orden", limit: 1 }),
      ]);
    } catch (e) {
      setMessage(`No se pudieron cargar los productos.\n\n${e.message}`);
      return;
    }
    const lista = prods?.items ?? prods ?? [];
    setProductos(lista);
    const actual = lista.find((p) => p.id === productoId) || lista[0] || null;
    setProductoId(actual?.id || "");
    const ultima = (page?.items ?? page ?? [])[0];
    setNumero(String((ultima?.orden || 23000) + 1));
  };

  useEffect(() => {
    cargar();
  }, []);

  const producto = productos.find((p) => p.id === productoId) || null;

  useEffect(() => {
    const codigos = (producto?.insumos || []).map((i) => i.codigo).filter(Boolean);
    if (!codigos.length) {
      setLotesInfo({});
      return;
    }
    let alive = true;
    setLotesInfo(null);
    db.entities.LoteInsumo.filter({ codigo: { $in: codigos } }).then((rows) => {
      if (!alive) return;
      const mapa = {};
      (rows || []).forEach((l) => {
        mapa[l.codigo] = mapa[l.codigo] || [];
        mapa[l.codigo].push(l);
      });
      setLotesInfo(mapa);
    }).catch((e) => {
      if (alive) setMessage(`No se pudieron cargar los lotes.\n\n${e.message}`);
    });
    return () => {
      alive = false;
    };
  }, [producto]);

  const unidadTxt = producto?.unidad === "KG" ? "KILOGR" : producto?.unidad || "";

  const composicion = useMemo(
    () => resolverComposicion({ producto, cantidad: cant, lotesInfo, lotesSel, ediciones, ajustes }),
    [producto, cant, ajustes, lotesSel, ediciones, lotesInfo]
  );

  // Del semielaborado elegido salen la partida, el vencimiento y el máximo teórico de la orden.
  const semis = composicion.filter((c) => c.esSemi && c.lote);
  const origen = semis[0]?.lote || null;
  const partida = partidaEd ?? origen?.partida ?? producto?.partida ?? "";
  const vencimiento = vencimientoEd ?? origen?.vto ?? producto?.vencimiento ?? "";
  const maximo = semis.length
    ? Math.min(...semis.map((c) => maximoTeorico(c.stock, c.factor, producto.unidad)))
    : null;

  const insumo = composicion[selIdx] || composicion[0] || null;

  const filasInfo = useMemo(() => {
    if (!insumo) return [];
    const [primero, ...resto] = insumo.asignados;
    if (!resto.length) return [insumo];
    return [
      { ...insumo, requerida: primero.cantidad - insumo.ajuste, stock: primero.existencias },
      ...resto.map((a, i) => ({
        idx: `e${i}`,
        tipo: insumo.tipo,
        factor: insumo.factor,
        analisis: a.analisis,
        vencimiento: a.vto,
        requerida: a.cantidad,
        ajuste: 0,
        stock: a.existencias,
        fijo: true,
      })),
    ];
  }, [insumo]);

  const guardar = async () => {
    if (!producto) {
      setMessage("Debe seleccionar un producto.");
      return;
    }
    if (!(cant > 0)) {
      setMessage("Ingrese una cantidad válida.");
      return;
    }
    if (producto.unidad === "UNIDADES" && !Number.isInteger(cant)) {
      setMessage("La cantidad debe ser un número entero de unidades.");
      return;
    }
    if (!lotesInfo) {
      setMessage("Todavía se están cargando los lotes. Intente nuevamente.");
      return;
    }
    const conProblema = composicion.find((c) => c.problema);
    if (conProblema) {
      setSelIdx(conProblema.idx);
      setMessage(conProblema.problema);
      return;
    }
    const sinAprobar = problemaCalidad(composicion, lotesAvisados);
    if (sinAprobar) {
      setMessage(sinAprobar);
      return;
    }
    setSaving(true);
    try {
      const nro = await db.rpc("emitir_orden", {
        p_producto: producto.id,
        p_cantidad: cant,
        p_partida: partida,
        p_vencimiento: vencimiento,
        p_fecha: fecha,
        p_insumos: composicion.map((c) => ({
          codigo: c.codigo,
          vto: c.vencimiento,
          lotes: c.asignados.map((a) => ({ id: a.id, cantidad: a.cantidad })),
        })),
      });
      setNumero(String(nro));
      setGuardada(true);
      setMessage(`Orden de producción N° ${nro} guardada correctamente.`);
    } catch (e) {
      setMessage(e.message);
      cargar(); // otra persona pudo haber usado el stock: se vuelve a leer
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <WindowFrame
        title="Ordenes de producción"
        onClose={() => navigate({ to: "/" })}
        className="h-[500px] w-[940px]"
      >
        <div className="flex min-h-0 flex-1 flex-col bg-[#ffffe1] p-[6px]">
          <div className="flex items-center gap-[10px] px-[4px]">
            <span className="whitespace-nowrap text-[15px] font-bold">Orden de producción Nº</span>
            <div className="w2k-field flex h-[22px] w-[104px] items-center justify-center bg-[#d4d0c8] text-[14px] font-bold text-[#0000ff]">
              {numero}
            </div>
            <span className="whitespace-nowrap text-[15px] font-bold">Fecha:</span>
            <div className="w2k-field flex h-[22px] w-[140px] items-center justify-center bg-white text-[14px] font-bold text-[#000]">
              {fecha}
            </div>
          </div>

          <div className={SEPARADOR} />

          <div className="flex items-end gap-[6px] px-[2px]">
            <div className="w-[322px] min-w-0">
              <span className={ETIQUETA}>Master - Nombre del producto</span>
              <ProductoSelect
                productos={productos}
                value={productoId}
                onChange={(id) => {
                  setProductoId(id);
                  setPartidaEd(null);
                  setVencimientoEd(null);
                  setSelIdx(0);
                  setAjustes({});
                  setLotesSel({});
                  setEdiciones({});
                }}
              />
            </div>
            <div className="w-[86px]">
              <span className={`${ETIQUETA} text-right`}>Cantidad</span>
              <NumInput
                aria-label="cantidad"
                className={`${CAMPO} bg-[#d4d0c8] text-right`}
                value={cant}
                onChange={setCant}
              />
            </div>
            <span className="w-[64px] pb-[1px] text-center text-[11px] font-bold">{unidadTxt}</span>
            <div className="w-[80px]">
              <span className={ETIQUETA}>Partida</span>
              <input className={CAMPO_NEGRO} value={partida} onChange={(e) => setPartidaEd(e.target.value)} />
            </div>
            <div className="w-[90px]">
              <span className={ETIQUETA}>Vencimiento</span>
              <input
                className={`${CAMPO_NEGRO} bg-[#c8dcc8] text-center`}
                value={vencimiento}
                onChange={(e) => setVencimientoEd(e.target.value)}
              />
            </div>
            <div className="w-[145px]">
              <span className={ETIQUETA}>Ajuste por valoración</span>
              <WinSelect value={ajusteVal} onChange={(e) => setAjusteVal(e.target.value)}>
                <option value="MANUAL">MANUAL</option>
                <option value="AUTOMATICO">AUTOMATICO</option>
              </WinSelect>
            </div>
            <button
              type="button"
              title="Recargar maestro"
              onClick={cargar}
              className="w2k-btn flex h-[18px] w-[20px] items-center justify-center rounded-full text-[10px]"
            >
              ⟳
            </button>
          </div>

          <div className="mt-[4px] flex items-end gap-[16px] px-[2px]">
            <div>
              <span className={ETIQUETA}>Fabricante</span>
              <WinSelect className="w-[250px]" value={fabricante} onChange={(e) => setFabricante(e.target.value)}>
                <option value="LABORATORIO ECZANE PHARMA S.A.">LABORATORIO ECZANE PHARMA S.A.</option>
                <option value="ECZANE SEGREGADOS">ECZANE SEGREGADOS</option>
              </WinSelect>
            </div>
            {producto?.etapa && (
              <span className="pb-[2px] text-[11px]">
                Etapa: <b>{producto.etapa}</b>
              </span>
            )}
            {maximo !== null && lotesInfo && (
              <span className={`pb-[2px] text-[11px] ${cant > maximo ? "text-[#cc0000]" : ""}`}>
                Máximo teórico{origen ? ` con la partida ${origen.partida}` : ""}:{" "}
                <b>
                  {fmtCant(maximo)} {unidadTxt}
                </b>
              </span>
            )}
          </div>

          <div className={SEPARADOR} />

          <div className="flex min-h-0 flex-1 gap-[8px]">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <div className="mb-[2px] text-center text-[11px]">Composición</div>
              <ComposicionGrid
                filas={composicion}
                selectedIdx={selIdx}
                onSelect={setSelIdx}
                onRequerida={(idx, valor) => {
                  const fila = composicion[idx];
                  if (fila) setCampo(fila.codigo, "requerida", valor);
                }}
              />
            </div>
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <InfoAdicional
                insumo={insumo}
                filas={filasInfo}
                onAjuste={(n) => insumo && setAjustes((prev) => ({ ...prev, [insumo.codigo]: n }))}
                onCampo={(campo, valor) => insumo && setCampo(insumo.codigo, campo, valor)}
                onSumatoria={() => insumo && setRegistros(insumo)}
                onLimpiar={() => setAjustes({})}
              />
            </div>
          </div>

          <div className={SEPARADOR} />

          <div className="flex justify-end gap-[8px] px-[2px]">
            <WinButton
              className="h-[24px] w-[104px]"
              onClick={() => setMessage("Guarde la orden para generar la vista previa.")}
            >
              Vista previa...
            </WinButton>
            <WinButton className="h-[24px] w-[104px]" onClick={guardar} disabled={saving}>
              Guardar
            </WinButton>
            <WinButton className="h-[24px] w-[104px]" onClick={() => navigate({ to: "/" })}>
              Cerrar
            </WinButton>
          </div>
        </div>
      </WindowFrame>

      {registros && (
        <RegistrosSeleccionados
          insumo={registros}
          onClose={() => setRegistros(null)}
          onAceptar={({ ids, cantidad: pedida }) => {
            setEdiciones((prev) => {
              const copia = { ...prev };
              const actual = copia[registros.codigo];
              if (actual) {
                const { analisis: _a, vto: _v, ...resto } = actual;
                copia[registros.codigo] = resto;
              }
              if (pedida !== undefined) copia[registros.codigo] = { ...copia[registros.codigo], requerida: pedida };
              return copia;
            });
            setLotesSel((prev) => ({ ...prev, [registros.codigo]: ids }));
            setRegistros(null);
          }}
        />
      )}

      {message && (
        <MessageBox
          title="Sistema Softway"
          message={message}
          onClose={() => {
            setMessage(null);
            if (guardada) navigate({ to: "/administrador-ordenes" });
          }}
        />
      )}
    </>
  );
}