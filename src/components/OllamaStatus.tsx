"use client";

import { useEffect, useState } from "react";

type Health =
  | { ok: true; host: string; model: string; modelAvailable: boolean }
  | { ok: false; host: string; model: string; modelAvailable?: boolean; error?: string; hint?: string };

export function OllamaStatus() {
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        const data = (await res.json()) as Health;
        if (!cancelled) setHealth(data);
      } catch {
        if (!cancelled) setHealth({ ok: false, host: "?", model: "?", error: "fetch failed" });
      }
    }
    check();
    const id = setInterval(check, 30_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  if (!health) {
    return <span className="text-xs text-[var(--muted)]">checking…</span>;
  }
  if (health.ok) {
    return (
      <span
        title={`Ollama ${health.host} — model ${health.model}`}
        className="inline-flex items-center gap-2 text-xs text-[var(--muted)]"
      >
        <span className="size-2 rounded-full bg-emerald-500" />
        {health.model}
      </span>
    );
  }
  return (
    <span
      title={health.hint ?? health.error ?? "Ollama unavailable"}
      className="inline-flex items-center gap-2 text-xs text-red-600"
    >
      <span className="size-2 rounded-full bg-red-500" />
      {health.modelAvailable === false ? "model not pulled" : "Ollama offline"}
    </span>
  );
}
