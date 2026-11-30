"use client";

import { useEffect, useLayoutEffect, useState } from "react";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60);

  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return "just now";
}

/** "3h ago", worked out in the browser: pages are served from Workers Cache
 *  (custom-worker.ts), so an age rendered on the server would stop at the age it had when the
 *  page was cached. Renders nothing on the server. */
export function TimeAgo({ date, parens = false }: { date: string; parens?: boolean }) {
  const [label, setLabel] = useState<string>();
  useIsoLayoutEffect(() => setLabel(timeAgo(new Date(date))), [date]);
  if (!label) return null;
  return <time dateTime={date}>{parens ? `(${label})` : label}</time>;
}
