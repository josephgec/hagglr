const COLORS: Record<string, string> = {
  serious_buyer: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  lowballer: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  dealer: "bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300",
  tire_kicker: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  scam: "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300",
  unclear: "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400",
};

const LABELS: Record<string, string> = {
  serious_buyer: "serious buyer",
  lowballer: "lowballer",
  dealer: "dealer",
  tire_kicker: "tire kicker",
  scam: "scam",
  unclear: "unclear",
};

export function ClassificationBadge({ classification }: { classification: string | null }) {
  if (!classification) {
    return <span className="text-[10px] uppercase tracking-wide font-medium px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500">analyzing…</span>;
  }
  const cls = COLORS[classification] ?? COLORS.unclear;
  const label = LABELS[classification] ?? classification;
  return <span className={`text-[10px] uppercase tracking-wide font-medium px-1.5 py-0.5 rounded ${cls}`}>{label}</span>;
}
