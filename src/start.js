import { createStart } from "@tanstack/react-start";
import { authMiddleware, base44RequestMiddleware } from "@/lib/auth-middleware";

// Every server function and server route gets `context.getBase44()`, acting as the visitor.
//
// Base44's error-capture middlewares (src/lib/error-capture.js) are intentionally NOT wired in here: they
// transitively import "cloudflare:workers" (via src/lib/error-capture.server.js), a module that only exists in
// the Cloudflare Workers runtime. This app now builds for Node (Railway via Nitro, see vite.config.js), so
// importing them would crash the server on startup. They only fed Base44's own error-reporting dashboard
// anyway, which isn't reachable outside Base44's Cloudflare hosting — errors surface in Railway's own logs
// instead. The files are untouched (Base44-managed) in case the app is ever deployed back to Base44 hosting.
export const startInstance = createStart(() => ({
  requestMiddleware: [base44RequestMiddleware],
  functionMiddleware: [authMiddleware],
}));

