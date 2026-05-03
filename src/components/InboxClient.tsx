"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ClassificationBadge } from "@/components/ClassificationBadge";

type ListedMessage = {
  id: string;
  contactName: string | null;
  channel: string;
  classification: string | null;
  rawText: string;
  status: string;
  scamFlags: string | null;
  createdAt: string;
};

export function InboxClient({ carId, initialMessages }: { carId: string; initialMessages: ListedMessage[] }) {
  const [showForm, setShowForm] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-md bg-[var(--accent)] text-[var(--background)] px-3 py-1.5 text-sm font-medium"
        >
          {showForm ? "Cancel" : "Paste new message"}
        </button>
      </div>
      {showForm ? <NewMessageForm carId={carId} onDone={() => setShowForm(false)} /> : null}

      {initialMessages.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border)] p-10 text-center text-sm text-[var(--muted)]">
          No messages yet. Paste in your first inbound buyer message above.
        </div>
      ) : (
        <ul className="space-y-2">
          {initialMessages.map((m) => <MessageRow key={m.id} carId={carId} m={m} />)}
        </ul>
      )}
    </div>
  );
}

function NewMessageForm({ carId, onDone }: { carId: string; onDone: () => void }) {
  const router = useRouter();
  const [contactName, setContactName] = useState("");
  const [channel, setChannel] = useState("marketplace");
  const [rawText, setRawText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ carId, contactName: contactName || null, channel, rawText }),
      });
      const data = await res.json();
      if (!res.ok && res.status !== 502) {
        throw new Error(data.error ?? "request failed");
      }
      // 502 means the message was saved but analysis failed — still navigate.
      router.push(`/cars/${carId}/messages/${data.message.id}`);
      router.refresh();
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <div className="text-xs font-medium mb-1">Contact (optional)</div>
          <input
            className="w-full rounded-md border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Buyer name"
          />
        </label>
        <label className="block">
          <div className="text-xs font-medium mb-1">Channel</div>
          <select
            className="w-full rounded-md border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
          >
            <option value="marketplace">Marketplace</option>
            <option value="email">Email</option>
            <option value="sms">SMS</option>
            <option value="other">Other</option>
          </select>
        </label>
      </div>
      <label className="block">
        <div className="text-xs font-medium mb-1">Inbound message</div>
        <textarea
          className="w-full rounded-md border border-[var(--border)] bg-transparent px-3 py-2 text-sm font-mono"
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          rows={6}
          placeholder="Paste the full message text..."
          required
        />
      </label>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex gap-2">
        <button
          disabled={loading || !rawText.trim()}
          className="rounded-md bg-[var(--accent)] text-[var(--background)] px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {loading ? "Analyzing… (~5–15s)" : "Analyze message"}
        </button>
        <button type="button" onClick={onDone} className="rounded-md border border-[var(--border)] px-3 py-2 text-sm">
          Cancel
        </button>
      </div>
    </form>
  );
}

function MessageRow({ carId, m }: { carId: string; m: ListedMessage }) {
  const flags = (() => {
    try { return JSON.parse(m.scamFlags ?? "[]") as string[]; } catch { return []; }
  })();
  const preview = m.rawText.length > 160 ? m.rawText.slice(0, 160) + "…" : m.rawText;
  return (
    <li>
      <Link
        href={`/cars/${carId}/messages/${m.id}`}
        className="block rounded-lg border border-[var(--border)] bg-[var(--card)] p-3 hover:border-[var(--foreground)]/30"
      >
        <div className="flex items-center gap-2 mb-1">
          <ClassificationBadge classification={m.classification} />
          <StatusBadge status={m.status} />
          {flags.length > 0 ? (
            <span className="text-xs text-red-600 font-medium">⚠ {flags.length} scam {flags.length === 1 ? "flag" : "flags"}</span>
          ) : null}
          <span className="ml-auto text-xs text-[var(--muted)]">{new Date(m.createdAt).toLocaleString()}</span>
        </div>
        <div className="text-sm">
          <span className="font-medium">{m.contactName ?? "(unknown)"}</span>
          <span className="text-[var(--muted)]"> · {m.channel}</span>
        </div>
        <div className="text-sm text-[var(--muted)] mt-1 whitespace-pre-wrap line-clamp-2">{preview}</div>
      </Link>
    </li>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cls = status === "pending"
    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
    : status === "sent"
    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
    : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
  return <span className={`text-[10px] uppercase tracking-wide font-medium px-1.5 py-0.5 rounded ${cls}`}>{status}</span>;
}
