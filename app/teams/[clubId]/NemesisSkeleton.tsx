import { Skeleton } from "@/components/ui/skeleton";
import { TableSkeleton } from "@/components/TableSkeleton";
import { NEMESIS_VOTES } from "@/lib/nemesis";

/** The Nemesis tab while its head-to-head scrape streams in: the intro line,
 *  then the vote table's frame with one row per vote. */
export function NemesisSkeleton() {
  return (
    <div className="max-w-xl space-y-3">
      <Skeleton className="h-4 w-3/4" />
      <TableSkeleton>
        {NEMESIS_VOTES.map(({ label }) => (
          <div key={label} className="flex items-center gap-3 px-3 py-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="ml-auto h-4 w-10" />
          </div>
        ))}
      </TableSkeleton>
    </div>
  );
}
