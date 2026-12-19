import { fmtQty } from "@/lib/produccion";

const TH = "border border-black px-[3px] py-[1px] text-left font-bold";

export default function ReporteOrden({ orden, insumos }) {
  if (!orden) {
    return (
      <div className="print-page flex min-h-[740px] w-[1050px] items-center justify-center bg-white text-[12px] text-black">
        No hay orden seleccionada
      </div>
    );
  }

  const sello = new Date().toLocaleString("es-AR", { hour12: true });

  return (
    <div
      className="print-page min-h-[740px] w-[1050px] bg-white px-[44px] py-[26px] text-[10px] text-black shadow-[0_0_12px_rgba(0,0,0,0.55)]"
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
    >
      <div className="flex items-start justify-between">
        <div className="pt-[6px] text-[13px] font-bold tracking-wide">LABORATORIO ECZANE PHARMA S A</div>

        <div className="w-[330px]">
          <div className="mb-[4px] text-right text-[9px]">Página: 0001</div>
          <table className="w-full border-collapse">
            <tbody>
              <tr>
                <td colSpan={3} className="border border-black px-[6px] py-[3px] text-[12px] font-bold">
                  ORDEN DE PRODUCCION:
                </td>
                <td className="border border-black px-[6px] py-[3px] text-right text-[12px] font-bold">
                  {String(orden.orden).padStart(8, "0")}
                </td>
              </tr>
              <tr>
                <td colSpan={4} className="border border-black px-[6px] py-[1px] text-center text-[10px]">
                  FECHA DE PROCESO
                </td>
              </tr>
              <tr>
                <td className="border border-black px-[6px] text-center">Emisión</td>
                <td className="border border-black px-[6px] text-center">Inicio</td>
                <td colSpan={2} className="border border-black px-[6px] text-center">
                  Finalización
                </td>
              </tr>
              <tr>
                <td className="border border-black px-[6px]">{orden.fecemi || ""}</td>
                <td className="border border-black px-[6px]">{orden.fcierre || ""}</td>
                <td colSpan={2} className="border border-black px-[6px]">
                  {orden.fcierre || ""}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <table className="mt-[10px] w-full border-collapse text-[10px]">
        <colgroup>
          <col style={{ width: "36%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "10%" }} />
        </colgroup>
        <tbody>
          <tr>
            <td rowSpan={3} className="border border-black px-[6px] py-[2px] align-top">
              <div className="text-[9px] font-bold">PRODUCTO</div>
              <div className="mt-[2px] font-bold">
                {orden.codart ? `${orden.codart} - ` : ""}
                {orden.ficha}
              </div>
            </td>
            <td className="border border-black px-[6px] py-[2px] align-top text-[9px] font-bold">PARTIDA</td>
            <td className="border border-black px-[6px] py-[2px] align-top text-[9px] font-bold">VENCIMIENTO</td>
            <td className="border border-black px-[6px] py-[2px] align-top text-[9px] font-bold">UNIDAD</td>
            <td colSpan={3} className="border border-black py-[1px] text-center font-bold tracking-[6px]">
              CANTIDAD
            </td>
            <td rowSpan={3} className="border border-black px-[4px] py-[2px] text-center align-top text-[9px] font-bold">
              <div>RNDTO</div>
              <div>%</div>
            </td>
          </tr>
          <tr>
            <td rowSpan={2} className="border border-black px-[6px] py-[2px]">
              {orden.partida}
            </td>
            <td rowSpan={2} className="border border-black px-[6px] py-[2px]">
              {orden.mnaavto}
            </td>
            <td rowSpan={2} className="border border-black px-[6px] py-[2px]">
              {orden.undesc}
            </td>
            <td className="border border-black px-[4px] py-[1px] text-center">Teórica</td>
            <td className="border border-black px-[4px] py-[1px] text-center">Esperada</td>
            <td className="border border-black px-[4px] py-[1px] text-center">Obtenida</td>
          </tr>
          <tr>
            <td className="border border-black px-[4px] py-[1px] text-center font-bold">{fmtQty(orden.cantidad)}</td>
            <td className="border border-black px-[4px]" />
            <td className="border border-black px-[4px]" />
          </tr>
        </tbody>
      </table>

      <table className="mt-[6px] w-full border-collapse text-[9px]">
        <colgroup>
          <col style={{ width: "33%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "6%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "6%" }} />
        </colgroup>
        <thead>
          <tr>
            <th rowSpan={2} className={TH}>
              INSUMO
            </th>
            <th rowSpan={2} className={TH}>
              ANALISIS/PARTIDA
            </th>
            <th rowSpan={2} className={TH}>
              VTO.
            </th>
            <th rowSpan={2} className={TH}>
              UM
            </th>
            <th colSpan={7} className="border border-black py-[1px] text-center font-bold tracking-[6px]">
              CANTIDAD
            </th>
            <th rowSpan={2} className={TH}>
              Factor
            </th>
          </tr>
          <tr>
            {["TEORICA", "Ajuste", "REQUERIDA", "ADICIONAL", "DEVUELTA", "DESCARTE", "UTILIZADA"].map((h) => (
              <th key={h} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {insumos.map((i) => (
            <tr key={i.id}>
              <td className="border border-black px-[4px] py-[1px]">
                {i.codigo} {i.insumo}
              </td>
              <td className="border border-black px-[4px] py-[1px]">{i.partida || i.analisis}</td>
              <td className="border border-black px-[4px] py-[1px]">{i.vto}</td>
              <td className="border border-black px-[4px] py-[1px]">{i.um}</td>
              <td className="border border-black px-[4px] py-[1px]">{fmtQty(i.teorica)}</td>
              <td className="border border-black px-[4px] py-[1px]">{fmtQty(i.ajuste)}</td>
              <td className="border border-black px-[4px] py-[1px]">{fmtQty(i.requerida)}</td>
              <td className="border border-black px-[4px] py-[1px]">{Number(i.adicional) ? fmtQty(i.adicional) : ""}</td>
              <td className="border border-black px-[4px] py-[1px]">{Number(i.devuelta) ? fmtQty(i.devuelta) : ""}</td>
              <td className="border border-black px-[4px] py-[1px]">{Number(i.descarte) ? fmtQty(i.descarte) : ""}</td>
              <td className="border border-black px-[4px] py-[1px]">{fmtQty(i.utilizada)}</td>
              <td className="border border-black px-[4px] py-[1px]" />
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-[6px] flex items-start">
        <table className="w-[620px] border-collapse text-[9px]">
          <tbody>
            <tr>
              <td className="w-[16%] border border-black px-[4px] py-[2px]">Firmantes:</td>
              <td className="w-[26%] border border-black px-[4px] py-[2px]">Emisión:</td>
              <td className="w-[22%] border border-black px-[4px] py-[2px]">Cierre:</td>
              <td className="border border-black px-[4px] py-[2px]">Control de calidad:</td>
            </tr>
          </tbody>
        </table>
        <div className="ml-2 pt-[2px] text-[6px] leading-[7px]">{sello} REINICIO 0 Job: designebase</div>
      </div>
    </div>
  );
}