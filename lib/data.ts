import { join } from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";

declare global {
  interface CloudflareEnv {
    DATA_BUCKET?: CloudflareEnv["NEXT_INC_CACHE_R2_BUCKET"];
    DATA_SECRET?: string;
  }
}

/** How long a Worker isolate trusts its copy of a data file before asking R2 whether it
 *  changed: an ETag check that costs no download when it hasn't. Under the second purge's
 *  delay (lib/page-cache.ts), so a page rendered from a file just replaced is purged again. */
const RECHECK_MS = 20_000;

interface Entry {
  value: Promise<unknown>;
  etag?: string;
  checkedAt: number;
}

const entries = new Map<string, Entry>();

const onWorkers = globalThis.navigator?.userAgent === "Cloudflare-Workers";

const parse = (file: string, text: string): unknown =>
  file.endsWith(".json") ? JSON.parse(text) : text.trim();

const serialize = (file: string, value: unknown): string =>
  file.endsWith(".json") ? JSON.stringify(value) : String(value);

async function fromBucket(file: string, prev?: Entry): Promise<{ value: unknown; etag: string }> {
  const { env } = await getCloudflareContext({ async: true });
  if (!env.DATA_BUCKET) throw new Error("[data] no DATA_BUCKET bound");
  const object = await env.DATA_BUCKET.get(
    file,
    prev?.etag ? { onlyIf: { etagDoesNotMatch: prev.etag } } : undefined,
  );
  if (!object) throw new Error(`[data] ${file} is missing from R2`);
  // An unchanged file answers the conditional get with its metadata and no body.
  if (!("body" in object)) {
    if (!prev) throw new Error(`[data] ${file} came back without a body`);
    return { value: await prev.value, etag: object.etag };
  }
  return { value: parse(file, await object.text()), etag: object.etag };
}

async function fromDisk(file: string): Promise<{ value: unknown; etag?: string }> {
  const { readFile } = await import("node:fs/promises");
  return { value: parse(file, await readFile(join(process.cwd(), "data", file), "utf-8")) };
}

/**
 * A data file a refresh publishes (scripts/outputs.ts), parsed: JSON, or a .txt's trimmed text.
 *
 * The data workflow uploads these to R2 rather than committing them, so fresh data reaches the
 * site without a deploy (each deploy cold-starts every isolate). A Worker keeps each file per
 * isolate and rechecks its ETag every 20 s; a failed recheck keeps the copy it has. Node
 * (next dev and build, tests, scripts) reads the files in data/.
 */
export function readData<T>(file: string): Promise<T> {
  const prev = entries.get(file);
  if (prev && (!onWorkers || Date.now() - prev.checkedAt < RECHECK_MS))
    return prev.value as Promise<T>;

  const loaded = onWorkers ? fromBucket(file, prev) : fromDisk(file);
  const entry: Entry = {
    checkedAt: Date.now(),
    etag: prev?.etag,
    value: loaded.then(
      (r) => {
        // Data is published before its stamp (lib/data-version.ts), but each file rechecks on
        // its own clock: one seen changed expires the rest, so a render keyed by a new stamp
        // never reads data older than it, and caches that under the stamp.
        if (prev && r.etag !== prev.etag) {
          for (const [other, e] of entries) if (other !== file) e.checkedAt = 0;
        }
        entry.etag = r.etag;
        return r.value;
      },
      (error) => {
        if (!prev) {
          if (entries.get(file) === entry) entries.delete(file);
          throw error;
        }
        console.error(`[data] ${file} recheck failed, keeping the copy:`, error);
        return prev.value;
      },
    ),
  };
  entries.set(file, entry);
  return entry.value as Promise<T>;
}

/** How often an update re-reads a file that another write changed under it. */
const UPDATE_ATTEMPTS = 3;

/**
 * Rewrites a data file from its current contents: `change` gets them parsed and returns the
 * new contents, or null to leave the file as it is. Returns whether it wrote.
 *
 * On a Worker each write only lands if the file hasn't changed since it was read (its ETag),
 * so two updates never drop each other's change, and this isolate serves the new contents at
 * once. A Preview binds production's bucket to read it, so only a Worker holding DATA_SECRET,
 * production's, may write. Node writes the dev fixture in data/.
 */
export async function updateData<T>(
  file: string,
  change: (current: T) => T | null,
): Promise<boolean> {
  if (!onWorkers) {
    const { readFile, writeFile } = await import("node:fs/promises");
    const path = join(process.cwd(), "data", file);
    const next = change(parse(file, await readFile(path, "utf-8")) as T);
    if (next === null) return false;
    await writeFile(path, serialize(file, next));
    entries.set(file, { value: Promise.resolve(next), checkedAt: Date.now() });
    return true;
  }

  const { env } = await getCloudflareContext({ async: true });
  if (!env.DATA_BUCKET) throw new Error("[data] no DATA_BUCKET bound");
  if (!env.DATA_SECRET) throw new Error("[data] only production writes the data bucket");
  for (let attempt = 0; attempt < UPDATE_ATTEMPTS; attempt++) {
    const object = await env.DATA_BUCKET.get(file);
    if (!object) throw new Error(`[data] ${file} is missing from R2`);
    const next = change(parse(file, await object.text()) as T);
    if (next === null) return false;
    const written = await env.DATA_BUCKET.put(file, serialize(file, next), {
      onlyIf: { etagMatches: object.etag },
    });
    if (written) {
      entries.set(file, {
        value: Promise.resolve(next),
        etag: written.etag,
        checkedAt: Date.now(),
      });
      return true;
    }
  }
  throw new Error(`[data] ${file} kept changing under the update`);
}
