import { dataStamp } from "@/lib/data-version";
import { TimeAgo } from "./TimeAgo";

export async function DataLastUpdated({ file = "updated-at.txt" }: { file?: string } = {}) {
  const stamp = await dataStamp(file);
  const updatedAt = stamp ? new Date(stamp) : new Date();

  const formatted = updatedAt.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="flex items-center justify-center gap-2 py-6 text-xs tracking-wide uppercase text-text-muted">
      <span className="inline-block size-1.5 rounded-full bg-text-muted" />
      <span>
        Updated {formatted}
        <span className="ml-1.5 text-text-secondary">
          <TimeAgo date={updatedAt.toISOString()} parens />
        </span>
      </span>
    </div>
  );
}
