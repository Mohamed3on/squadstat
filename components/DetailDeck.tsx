"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface DetailDeckProps {
  /** `count` rides beside the label: how many rows the section holds. */
  sections: { value: string; label: string; count?: number }[];
  children: ReactNode;
}

/** The tab strip fades out on any side that has more tabs past its edge, so a
 *  phone shows that it scrolls instead of cutting "Squad" to "quad". */
const EDGE_MASK = {
  none: "",
  left: "[mask-image:linear-gradient(to_right,transparent,black_1.5rem)]",
  right: "[mask-image:linear-gradient(to_left,transparent,black_1.5rem)]",
  both: "[mask-image:linear-gradient(to_right,transparent,black_1.5rem,black_calc(100%-1.5rem),transparent)]",
};

export function DetailDeck({ sections, children }: DetailDeckProps) {
  const keys = sections.map((s) => s.value);
  const keySet = new Set(keys);
  const panels = Children.toArray(children);

  const [active, setActive] = useState(keys[0]);
  const [edges, setEdges] = useState<keyof typeof EDGE_MASK>("none");
  const deckRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (keySet.has(hash)) setActive(hash);

    // A hash link on the page (DeckLink) names a tab: open it and bring the deck into view.
    const onHashChange = () => {
      const h = window.location.hash.slice(1);
      if (!keySet.has(h)) return;
      setActive(h);
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      deckRef.current?.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const update = () => {
      const left = list.scrollLeft > 1;
      const right = list.scrollLeft + list.clientWidth < list.scrollWidth - 1;
      setEdges(left && right ? "both" : left ? "left" : right ? "right" : "none");
    };
    update();
    list.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(list);
    return () => {
      list.removeEventListener("scroll", update);
      resize.disconnect();
    };
  }, []);

  // Keep the open tab's trigger inside the strip, e.g. when a link opens the last tab.
  useEffect(() => {
    const list = listRef.current;
    const trigger = list?.querySelector<HTMLElement>('[data-state="active"]');
    if (!list || !trigger) return;
    const t = trigger.getBoundingClientRect();
    const l = list.getBoundingClientRect();
    if (t.left < l.left) list.scrollLeft -= l.left - t.left + 24;
    else if (t.right > l.right) list.scrollLeft += t.right - l.right + 24;
  }, [active]);

  const onValueChange = useCallback((v: string) => {
    setActive(v);
    window.history.replaceState(null, "", `#${v}`);
  }, []);

  return (
    <section ref={deckRef} className="mt-8 scroll-mt-20">
      <div className="overflow-hidden rounded-2xl border border-border-subtle bg-[linear-gradient(180deg,rgba(13,17,23,0.94),rgba(8,10,12,0.96))]">
        <div className="px-5 py-4 sm:px-6">
          <Tabs value={active} onValueChange={onValueChange}>
            <TabsList ref={listRef} className={EDGE_MASK[edges]}>
              {sections.map((section) => (
                <TabsTrigger key={section.value} value={section.value}>
                  {section.label}
                  {section.count !== undefined && (
                    <span className="ml-1.5 font-value text-xs text-text-muted">
                      {section.count}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <div className="p-5 sm:p-6">{panels[keys.indexOf(active)]}</div>
      </div>
    </section>
  );
}
