"use client";

import type { ReactNode } from "react";

/**
 * A link to one of the page's `DetailDeck` tabs: it opens the tab and scrolls
 * the deck into view. It announces the hash itself, because setting the hash
 * the URL already carries fires no `hashchange`, and a second tap on the same
 * link would otherwise do nothing.
 */
export function DeckLink({
  tab,
  className,
  children,
}: {
  tab: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={`#${tab}`}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        window.history.replaceState(null, "", `#${tab}`);
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      }}
    >
      {children}
    </a>
  );
}
