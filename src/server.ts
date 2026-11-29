import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

type AssetsBinding = {
  fetch: (request: Request) => Promise<Response>;
};

// With Cloudflare's Vite plugin the platform serves static files before the Worker runs, so this
// binding is absent there. Hosts that hand static files to the Worker instead (a plain
// `ASSETS` binding) get them served here, and anything the assets layer doesn't have falls
// through to SSR.
function getAssetsBinding(env: unknown): AssetsBinding | undefined {
  const assets = (env as { ASSETS?: AssetsBinding } | null | undefined)?.ASSETS;
  return assets && typeof assets.fetch === "function" ? assets : undefined;
}

// Only paths that name a file (`/assets/index-abc.js`, `/robots.txt`, `/favicon.ico`) go to the
// assets layer: page routes must always reach the server entry, never an SPA-style fallback.
function isStaticFilePath(pathname: string): boolean {
  const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
  return lastSegment.includes(".");
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const assets = getAssetsBinding(env);
      if (
        assets &&
        (request.method === "GET" || request.method === "HEAD") &&
        isStaticFilePath(new URL(request.url).pathname)
      ) {
        const assetResponse = await assets.fetch(request);
        if (assetResponse.status !== 404) return assetResponse;
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
