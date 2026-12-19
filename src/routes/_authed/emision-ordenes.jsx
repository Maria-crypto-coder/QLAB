import { createFileRoute } from "@tanstack/react-router";
import OrdenNuevaWindow from "@/components/produccion/OrdenNuevaWindow";

export const Route = createFileRoute("/_authed/emision-ordenes")({
  head: () => ({ meta: [{ title: "Emisión de Ordenes" }] }),
  component: OrdenNuevaWindow,
});