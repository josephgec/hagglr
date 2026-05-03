"use client";

import { useEffect, useState } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [ollamaDown, setOllamaDown] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.ok)
      .then((ok) => setOllamaDown(!ok))
      .catch(() => setOllamaDown(true));
  }, []);

  return (
    <div className="space-y-4 max-w-xl">
      <h1 className="text-xl font-semibold tracking-tight">Something broke</h1>

      {ollamaDown === true ? (
        <div className="rounded-lg border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/20 p-4 space-y-2 text-sm">
          <p className="font-medium">Ollama doesn&apos;t look reachable.</p>
          <p>This app needs a local Ollama server. Start it (open the Ollama desktop app, or run <code className="font-mono bg-black/5 dark:bg-white/10 px-1 rounded">ollama serve</code>) and refresh.</p>
          <p>Make sure the configured model is pulled: <code className="font-mono bg-black/5 dark:bg-white/10 px-1 rounded">ollama pull qwen2.5:7b-instruct</code></p>
        </div>
      ) : null}

      <pre className="rounded-md border border-[var(--border)] bg-[var(--card)] p-3 text-xs whitespace-pre-wrap">{error.message}</pre>

      <button
        onClick={reset}
        className="rounded-md bg-[var(--accent)] text-[var(--background)] px-3 py-1.5 text-sm"
      >
        Try again
      </button>
    </div>
  );
}
