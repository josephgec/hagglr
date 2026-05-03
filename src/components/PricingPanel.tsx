"use client";

import { useState } from "react";
import type { PricingSuggestion } from "@/lib/schemas";

type Car = {
  id: string;
  year: number | null;
  make: string | null;
  model: string | null;
  mileage: number | null;
};

export function PricingPanel({ carId, car }: { carId: string; car: Car }) {
  const [comps, setComps] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PricingSuggestion | null>(null);

  async function suggest() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/pricing/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ carId, pastedComps: comps }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "request failed");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <label className="block">
          <div className="text-xs font-medium mb-1">Comparable listings</div>
          <textarea
            className="w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm font-mono"
            value={comps}
            onChange={(e) => setComps(e.target.value)}
            rows={10}
            placeholder={`Examples — paste anything you found:\n\n- 2003 Honda Accord EX-V6, 138k mi, $4,800, clean carfax — craigslist.org/...\n- 2004 Honda Accord LX, 155k mi, $3,900, minor body damage — facebook marketplace\n- ...`}
          />
        </label>
        <p className="text-xs text-[var(--muted)] mt-1">
          Looking up: {car.year ?? "?"} {car.make ?? "?"} {car.model ?? "?"}{car.mileage != null ? `, ${car.mileage.toLocaleString()} mi` : ""}
        </p>
      </div>

      <button
        onClick={suggest}
        disabled={loading}
        className="rounded-md bg-[var(--accent)] text-[var(--background)] px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        {loading ? "Thinking… (local model, ~5–15s)" : "Suggest a price"}
      </button>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {result ? (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
          <div className="flex items-baseline gap-3">
            <ConfidencePill value={result.confidence} />
            <span className="text-xs text-[var(--muted)]">model suggestion</span>
          </div>

          {result.suggestedAsking != null || result.range ? (
            <div className="space-y-1">
              {result.suggestedAsking != null ? (
                <div className="text-3xl font-semibold">${result.suggestedAsking.toLocaleString()}</div>
              ) : null}
              {result.range ? (
                <div className="text-sm text-[var(--muted)]">
                  Range: ${result.range.low.toLocaleString()} – ${result.range.high.toLocaleString()}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-md bg-amber-50 border border-amber-300 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              The model declined to suggest a price. {result.reasoning}
            </div>
          )}

          {(result.suggestedAsking != null || result.range) && (
            <div>
              <div className="text-xs uppercase tracking-wide text-[var(--muted)] mb-1">Reasoning</div>
              <p className="text-sm whitespace-pre-wrap">{result.reasoning}</p>
            </div>
          )}

          {result.missingInfo.length > 0 ? (
            <div>
              <div className="text-xs uppercase tracking-wide text-[var(--muted)] mb-1">What would tighten this</div>
              <ul className="list-disc list-inside text-sm space-y-0.5">
                {result.missingInfo.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ConfidencePill({ value }: { value: "low" | "medium" | "high" }) {
  const cls = value === "high"
    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
    : value === "medium"
    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
    : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cls}`}>{value} confidence</span>;
}
