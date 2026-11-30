"use client";

import { DEV_DATA_MODES, type DevDataMode } from "@/lib/dev-break-ui";

const LABELS: Record<DevDataMode, string> = {
  demo: "Demo data",
  worst: "Worst case",
  empty: "Empty",
  one: "One",
  huge: "2,253 rows",
};

/** Dev-only switch between real and worst-case data; reloads so the server swaps the fixture. */
export function DevDataToggle({ mode }: { mode: DevDataMode }) {
  const select = (next: DevDataMode) => {
    const url = new URL(window.location.href);
    if (next === "demo") url.searchParams.delete("data");
    else url.searchParams.set("data", next);
    window.location.assign(url);
  };
  return (
    <div className="fixed bottom-4 left-1/2 z-[1000] flex -translate-x-1/2 gap-0.5 rounded-full bg-neutral-300 p-0.5 font-sans text-xs text-neutral-700 shadow">
      {DEV_DATA_MODES.map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => select(m)}
          className={`whitespace-nowrap rounded-full px-2.5 py-1 ${m === mode ? "bg-white text-black" : ""}`}
        >
          {LABELS[m]}
        </button>
      ))}
    </div>
  );
}
