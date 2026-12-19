import { createFileRoute } from "@tanstack/react-router";
import OrdenesWindow from "@/components/produccion/OrdenesWindow";

export const Route = createFileRoute("/_authed/administrador-ordenes")({
  head: () => ({ meta: [{ title: "Administrador de Ordenes" }] }),
  component: () => <OrdenesWindow variant="administrador" />,
});