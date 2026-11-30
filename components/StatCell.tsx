import type { ReactNode } from "react";

/** The colour a list's sort stat takes: green for output, blue for money, white for the rest. */
export function leadTone(key: string): string {
  if (key === "ga" || key === "recent") return "text-accent-hot";
  if (key === "value") return "text-accent-blue";
  return "text-text-primary";
}

/**
 * One figure of a player row, over its label. The row's sort stat is the `lead`:
 * larger and in its colour, while every other figure stays a quiet grey, so the
 * number the list is ranked by is the one the eye lands on.
 */
export function StatCell({
  value,
  label,
  lead = false,
  tone,
  title,
  className = "",
}: {
  value: ReactNode;
  label: string;
  lead?: boolean;
  tone?: string;
  title?: string;
  className?: string;
}) {
  return (
    <div className={className} title={title}>
      <p
        className={`truncate font-value leading-tight ${lead ? `text-base ${tone ?? "text-text-primary"}` : "text-sm text-text-secondary"}`}
      >
        {value}
      </p>
      <p className="truncate text-[11px] leading-tight text-text-muted">{label}</p>
    </div>
  );
}
