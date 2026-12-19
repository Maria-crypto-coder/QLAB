import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Laboratorio Eczane Pharma" }] }),
  component: Home,
});

function Home() {
  return <div className="h-full w-full bg-white" />;
}