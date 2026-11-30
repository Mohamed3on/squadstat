import { getCloudflareContext } from "@opennextjs/cloudflare";

type PurgeOptions = { purgeEverything: true } | { pathPrefixes: string[] };

/** Workers Cache's handle on the execution context (custom-worker.ts caches the pages). Absent
 *  under `next dev` and `wrangler dev`, which don't emulate it. */
interface WorkerCache {
  purge(options: PurgeOptions): Promise<{
    success: boolean;
    errors: { code: number; message: string }[];
  }>;
}

/** A render that read the old data can finish after the first purge and store it: purge again
 *  once it has, as late as waitUntil allows (30 s after the response). */
const SECOND_PURGE_MS = 25_000;

/** One page's purge at most this often per isolate. */
const PATH_PURGE_GAP_MS = 5 * 60_000;
const lastPathPurge = new Map<string, number>();

async function purgeOnce(cache: WorkerCache, options: PurgeOptions, reason: string) {
  const result = await cache
    .purge(options)
    .catch((error: unknown) => ({ success: false, errors: [error] }));
  if (!result.success) console.error(`[page-cache] purge for ${reason} failed:`, result.errors);
}

/** Drops the cached pages (every page, or those under `pathPrefix`), so the next request
 *  renders what a refresh just stored. Purges share Cloudflare's Free tier rate (5 a minute,
 *  bursts of 25): call it once per refresh, not once per copy. */
export async function purgePages(reason: string, pathPrefix?: string): Promise<void> {
  const { ctx } = await getCloudflareContext({ async: true });
  const cache = (ctx as unknown as { cache?: WorkerCache }).cache;
  if (!cache) return;
  if (pathPrefix) {
    // Anyone can press a club's refresh, and nothing else gates this purge (a copy refresh
    // waits five minutes between scrapes): a loop on it would spend the purge rate the
    // scheduled refresh needs.
    const last = lastPathPurge.get(pathPrefix);
    if (last && Date.now() - last < PATH_PURGE_GAP_MS) return;
    lastPathPurge.set(pathPrefix, Date.now());
  }
  const options: PurgeOptions = pathPrefix
    ? { pathPrefixes: [pathPrefix] }
    : { purgeEverything: true };
  await purgeOnce(cache, options, reason);
  ctx.waitUntil(
    new Promise((resolve) => setTimeout(resolve, SECOND_PURGE_MS)).then(() =>
      purgeOnce(cache, options, reason),
    ),
  );
}
