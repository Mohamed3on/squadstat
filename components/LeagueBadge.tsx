import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getLeagueLogoUrl, getLeagueUrl, getLeagueStyle } from "@/lib/leagues";
import { leagueLogoUrl } from "@/lib/transfermarkt/image";

interface LeagueBadgeProps {
  league: string;
  /** Transfermarkt competition code, for the leagues outside the top five.
   *  Without it a Championship or Torneo Clausura badge carries no logo and no
   *  link to its league page (/leagues/gb2). */
  code?: string;
  variant?: "inline" | "badge";
}

/** Its links aren't prefetched: scrolling /squad-values rendered 11 league pages nobody opened, and
 *  those outside the top five scrape Transfermarkt when their copy has expired. */
export function LeagueBadge({ league, code, variant = "badge" }: LeagueBadgeProps) {
  const logoUrl = getLeagueLogoUrl(league) ?? (code ? leagueLogoUrl(code) : undefined);
  const url = getLeagueUrl(league, code);
  const logo = logoUrl && (
    <img src={logoUrl} alt="" className="w-3.5 h-3.5 object-contain rounded-sm bg-white/90 p-px" />
  );

  if (variant === "inline") {
    const content = (
      <>
        {logo}
        {league}
      </>
    );
    return url ? (
      <Link
        href={url}
        prefetch={false}
        className="hidden sm:flex items-center gap-1 ml-auto text-xs uppercase tracking-wide text-text-secondary hover:underline"
      >
        {content}
      </Link>
    ) : (
      <span className="hidden sm:flex items-center gap-1 ml-auto text-xs uppercase tracking-wide text-text-secondary">
        {content}
      </span>
    );
  }

  // badge variant
  const style = getLeagueStyle(league);
  const badge = (
    <Badge
      className={cn(
        "text-[10px] sm:text-xs inline-flex items-center gap-1 hover:opacity-80 transition-opacity",
        style.bg,
        style.text,
      )}
    >
      {logo}
      {league}
    </Badge>
  );
  return url ? (
    <Link href={url} prefetch={false}>
      {badge}
    </Link>
  ) : (
    badge
  );
}
