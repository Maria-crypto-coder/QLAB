// Node/Nitro entry point (Railway, or any non-Cloudflare host). Unlike src/server.js (Base44-managed, Cloudflare
// Workers only), this does NOT import src/lib/error-capture.server.js: that file imports "cloudflare:workers",
// a module that only exists in the Workers runtime and crashes a Node process on import. Base44's error-reporting
// feed is Cloudflare-only; on Railway errors simply surface in the platform's own logs instead.
import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";

export default { fetch: createStartHandler(defaultStreamHandler) };
