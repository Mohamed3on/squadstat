// OpenNext's generated worker only handles fetch; this wraps it to add the hourly cron
// declared in wrangler.jsonc, run as a request to its route, the data workflow's door
// to the data bucket, and which responses Workers Cache may keep.
// Excluded from tsconfig: type-checking would follow this import into the build output.

// @ts-ignore `.open-next/worker.js` is generated at build time
import { default as handler } from "./.open-next/worker.js";

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  exports: { default: { fetch(request: Request): Promise<Response> } };
  cache?: {
    purge(options: { purgeEverything: true }): Promise<{ success: boolean }>;
  };
}

interface Env {
  CRON_SECRET: string;
  DATA_SECRET?: string;
  DATA_BUCKET: {
    get(key: string): Promise<{ body: ReadableStream; httpEtag: string } | null>;
    put(key: string, value: ArrayBuffer): Promise<unknown>;
  };
}

const PUBLIC_FILES = new Set(["squad-values.json", "national-team-values.json"]);

/** `/_data/<file>`: the data workflow reads (GET) and publishes (PUT) the data files
 *  (scripts/outputs.ts) that lib/data.ts serves pages from. Handled here, before OpenNext,
 *  so it never loads the Next server. Without DATA_SECRET (a Preview) it doesn't exist. */
async function dataFile(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  file: string,
): Promise<Response> {
  // The squad values the site already shows are readable by anyone (Sofa ranks live matches by them).
  const open = request.method === "GET" && PUBLIC_FILES.has(file);
  if (
    !open &&
    (!env.DATA_SECRET || request.headers.get("authorization") !== `Bearer ${env.DATA_SECRET}`)
  ) {
    return new Response("Unauthorized", { status: 401 });
  }
  // The data workflow calls this once its files are published, and again after isolates
  // have rechecked them (lib/data.ts), so cached pages never outlive the data they show.
  if (file === "purge" && request.method === "POST") {
    const result = await ctx.cache?.purge({ purgeEverything: true });
    return new Response(result?.success === false ? "Purge failed" : "Purged", {
      status: result?.success === false ? 502 : 200,
    });
  }
  if (!/^[a-z0-9-]+\.(json|txt)$/.test(file)) return new Response("Bad file", { status: 400 });
  if (request.method === "PUT") {
    await env.DATA_BUCKET.put(file, await request.arrayBuffer());
    return new Response("Stored", { status: 201 });
  }
  if (request.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const object = await env.DATA_BUCKET.get(file);
  return object
    ? new Response(object.body, { headers: { etag: object.httpEtag } })
    : new Response("Not found", { status: 404 });
}

/** How long Workers Cache keeps a page at most. Pages are purged whenever a copy or the
 *  published data changes (lib/page-cache.ts, dataFile); this only bounds a render that went
 *  wrong, and the scheduled refresh replaces the 2-hourly copies on that cadence anyway. */
const PAGE_MAX_AGE = 2 * 60 * 60;

/** An ISR page (`revalidate`) regenerates through OpenNext's queue, which fetches it over
 *  WORKER_SELF_REFERENCE: Workers Cache would answer that fetch itself and the page would
 *  never regenerate. A static prerender (a year's s-maxage) never regenerates, so it may stay. */
const isIsr = (response: Response) =>
  response.headers.has("x-nextjs-cache") &&
  !response.headers.get("cache-control")?.includes("s-maxage=31536000");

/** A page renders the same for everyone until the data under it changes, so a GET that
 *  answered 200 is kept at the edge, where a hit never runs the Worker (bots and Next's
 *  prefetches were most of its CPU). The edge-only header leaves the browser's
 *  Cache-Control alone. Everything else, the API above all, is never stored. */
function withEdgeCaching(request: Request, response: Response): Response {
  const { pathname } = new URL(request.url);
  const page =
    (request.method === "GET" || request.method === "HEAD") &&
    response.status === 200 &&
    !pathname.startsWith("/api/") &&
    !pathname.startsWith("/_data/") &&
    !response.headers.has("set-cookie") &&
    !isIsr(response);
  const cached = new Response(response.body, response);
  cached.headers.set("cloudflare-cdn-cache-control", page ? `max-age=${PAGE_MAX_AGE}` : "no-store");
  return cached;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/_data/")) {
      return withEdgeCaching(request, await dataFile(request, env, ctx, pathname.slice(7)));
    }
    return withEdgeCaching(request, await handler.fetch(request, env, ctx));
  },
  async scheduled(_controller: unknown, env: Env, ctx: ExecutionContext) {
    const request = new Request("https://squadstat.com/api/cron/refresh", {
      headers: { authorization: `Bearer ${env.CRON_SECRET}` },
    });
    // Through the Worker's own fetch handler rather than straight into OpenNext: the refresh
    // purges the pages it changed (lib/page-cache.ts), and Workers Cache's purge is only
    // confirmed from a fetch invocation. The Authorization header keeps it out of the cache.
    ctx.waitUntil(ctx.exports.default.fetch(request));
  },
};

// @ts-ignore `.open-next/worker.js` is generated at build time
export { DOQueueHandler } from "./.open-next/worker.js";
