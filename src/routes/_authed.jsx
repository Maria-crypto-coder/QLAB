import { createFileRoute, Outlet } from "@tanstack/react-router";
import DesktopShell from "@/components/win/DesktopShell";

// Login gate removed for this test build: every page under this layout is reachable without
// signing in. To restore it, bring back `beforeLoad: requireSignedIn, errorComponent: AuthGateError`
// (from "@/components/auth/AuthGate"). `ssr: false` stays: these pages fetch their data
// client-side and don't need a signed-in visitor to render.
export const Route = createFileRoute("/_authed")({
  ssr: false,
  component: AuthedLayout,
});

function AuthedLayout() {
  return (
    <DesktopShell>
      <Outlet />
    </DesktopShell>
  );
}