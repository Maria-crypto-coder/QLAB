import { createFileRoute } from "@tanstack/react-router";
import LotesInsumosWindow from "@/components/produccion/LotesInsumosWindow";

export const Route = createFileRoute("/_authed/lotes-insumos")({
  head: () => ({ meta: [{ title: "Lotes de insumos" }] }),
  component: LotesInsumosWindow,
});