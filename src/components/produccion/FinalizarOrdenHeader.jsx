import { DEPOSITOS, DEPOSITO_DESCARTES, fmtQty } from "@/lib/produccion";
import NumInput from "@/components/win/NumInput";
import { WinButton, WinCheckbox, WinLabel, WinSelect, WinValue } from "@/components/win/fields";

export default function FinalizarOrdenHeader({
  orden,
  cantReal,
  onCantReal,
  desactivar,
  onDesactivar,
  deposito,
  onDeposito,
  onFinalizar,
  onCancelar,
  saving,
}) {
  return (
    <div className="flex gap-3 px-[6px] pt-[4px]">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-[6px]">
          <WinLabel className="w-[116px]">Orden Número:</WinLabel>
          <WinValue className="w-[82px] justify-center">{orden.orden}</WinValue>
          <WinLabel className="w-[34px]">Fecha</WinLabel>
          <WinValue className="w-[84px] justify-center">{orden.fecemi}</WinValue>
          <WinLabel className="w-[42px]">Partida</WinLabel>
          <WinValue className="w-[76px] justify-center">{orden.partida}</WinValue>
          <WinLabel className="w-[68px]">Vencimiento</WinLabel>
          <WinValue className="w-[76px] justify-center">{orden.mnaavto}</WinValue>
        </div>

        <div className="mt-[6px] flex items-center gap-[6px]">
          <WinLabel className="w-[116px]">Producto:</WinLabel>
          <WinValue className="flex-1">{orden.ficha}</WinValue>
        </div>

        <div className="mt-[6px] flex items-center gap-[6px]">
          <WinLabel className="w-[116px]">Cantidad Teórica:</WinLabel>
          <WinValue className="w-[86px] justify-end">{fmtQty(orden.cantidad)}</WinValue>
          <WinLabel className="w-[90px]">Cantidad Real:</WinLabel>
          <NumInput
            aria-label="cantidad real"
            className="w2k-field h-[18px] w-[86px] px-[3px] text-right text-[11px] font-bold leading-[16px] text-[#0000ff]"
            value={cantReal}
            onChange={onCantReal}
          />
          <WinValue className="w-[86px] justify-center">{orden.undesc || "UNIDADES"}</WinValue>
          <WinCheckbox
            className="ml-auto"
            checked={desactivar}
            onChange={onDesactivar}
            label="Desactivar comprobación"
          />
        </div>

        <div className="mt-[6px] flex items-start gap-[6px]">
          <WinLabel className="mt-[2px] w-[116px]">Depósito:</WinLabel>
          <div className="min-w-0 flex-1">
            <div className="mb-[2px] text-[11px] leading-[13px]">Al finalizar acumular stock en este depósito</div>
            <WinSelect value={deposito} onChange={(e) => onDeposito(e.target.value)}>
              {DEPOSITOS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} - {d.label}
                </option>
              ))}
            </WinSelect>
          </div>
        </div>

        <div className="mt-[6px] flex items-center gap-[6px]">
          <WinLabel className="w-[116px] leading-[13px]">Depósito descartes:</WinLabel>
          <div className="w2k-field flex h-[18px] flex-1 items-center bg-[#ff0000] px-[3px] text-[11px] text-[#000]">
            {DEPOSITO_DESCARTES}
          </div>
        </div>
      </div>

      <div className="flex w-[104px] shrink-0 flex-col gap-[6px]">
        <WinButton onClick={onFinalizar} disabled={saving} className="w-full">
          Finalizar
        </WinButton>
        <WinButton onClick={onCancelar} disabled={saving} className="w-full">
          Cancelar
        </WinButton>
      </div>
    </div>
  );
}