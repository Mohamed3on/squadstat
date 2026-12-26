import Link from "next/link";
import type { ReactNode } from "react";
import { getTeamDetailHref } from "@/lib/format";
import { crestUrl } from "@/lib/transfermarkt/image";

/**
 * A club as it reads inside a ranking row: crest, name, link to its own page.
 * The crest sits on a white tile, as the nav's league crests do, so a black one
 * (Juventus, Newcastle) doesn't vanish into the dark row.
 *
 * `children` is whatever that particular table pins to the name — a star for a
 * club topping two measures, a badge, nothing at all. `tone` colours the name
 * when the row signals something about this club; it inherits otherwise.
 */
export function ClubCell({
  id,
  name,
  tone = "",
  children,
}: {
  id: string;
  name: string;
  tone?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <img
        src={crestUrl(id)}
        alt=""
        loading="lazy"
        className="size-5 shrink-0 rounded bg-white object-contain p-px"
      />
      <Link
        href={getTeamDetailHref(id)}
        prefetch={false}
        className={`truncate text-sm font-bold hover:underline ${tone}`}
      >
        {name}
      </Link>
      {children}
    </div>
  );
}
