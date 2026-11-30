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
 *  once it has. */
const SECOND_PURGE_MS = 10_000;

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
  const { ctx } = getCloudflareContext();
  const cache = (ctx as unknown as { cache?: WorkerCache }).cache;
  if (!cache) return;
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
