import type { ComponentProps } from "react";
import NextLink from "next/link";

/** next/link that loads a page only when it is clicked. Prefetching rendered every page a list linked to as it scrolled
 *  into view: 1.1 s of Worker CPU for one scroll of /players, against 0.2 s for the page itself. `prefetch` turns it on
 *  where a click is likely. */
export function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
