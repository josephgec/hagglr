"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ClassificationBadge } from "@/components/ClassificationBadge";

const SCAM_FLAG_LABELS: Record<string, string> = {
  overpayment_offer: "Offering more than asking — classic overpayment scam.",
  shipper_pickup: "Wants to send their own shipper instead of seeing the car.",
  out_of_state_cashier_check: "Out-of-state cashier's check / money order.",
  refuses_inspection: "Avoiding any in-person viewing or inspection.",
  manufactured_urgency: "Pushing to close immediately with no real reason.",
  off_platform_immediately: "Wants to move to email/SMS/WhatsApp right away.",
  generic_copy_paste: "Reads like a form letter — no real reference to the car.",
  unusual_payment_method: "Asking for a non-standard payment method (gift cards, crypto, wire, etc).",
  other: "Other suspicious pattern.",
};

type Msg = {
  id: string;
  contactName: string | null;
  channel: string;
  rawText: string;
  classification: string | null;
  confidence: number | null;
  scamFlags: string | null;
  reasoning: string | null;
  draftReply: string | null;
  finalReply: string | null;
  status: string;
  createdAt: string;
};

export function MessageDetail({ carId, message }: { carId: string; message: Msg }) {
  const router = useRouter();
  const [reply, setReply] = useState(message.finalReply ?? message.draftReply ?? "");
  const [status, setStatus] = useState(message.status);
  const [showReasoning, setShowReasoning] = useState(false);
  const [busy, setBusy] = useState<null | "save" | "regen" | "approve" | "reject">(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmingScam, setConfirmingScam] = useState(false);

  const flags: string[] = (() => {
    try { return JSON.parse(message.scamFlags ?? "[]") as string[]; } catch { return []; }
  })();

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  async function patch(data: { draftReply?: string; finalReply?: string; status?: string }) {
    const res = await fetch(`/api/messages/${message.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error(d.error ?? "save failed");
    }
    return res.json();
  }

  async function regenerate() {
    setBusy("regen");
    setError(null);
    try {
      const res = await fetch(`/api/messages/${message.id}/regenerate`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "regenerate failed");
      router.refresh();
      setReply(data.message.draftReply ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "regenerate failed");
    } finally {
      setBusy(null);
    }
  }

  async function saveEdit() {
    setBusy("save");
    setError(null);
    try {
      await patch({ draftReply: reply });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "save failed");
    } finally {
      setBusy(null);
    }
  }

  async function approveAndCopy() {
    if (flags.length > 0 && !confirmingScam) {
      setConfirmingScam(true);
      return;
    }
    setBusy("approve");
    setError(null);
    try {
      await navigator.clipboard.writeText(reply);
      await patch({ finalReply: reply, status: "sent" });
      setStatus("sent");
      setCopied(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "approve failed");
    } finally {
      setBusy(null);
      setConfirmingScam(false);
    }
  }

  async function reject() {
    setBusy("reject");
    setError(null);
    try {
      await patch({ status: "rejected" });
      setStatus("rejected");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "reject failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4">
        <div className="flex items-center gap-2 mb-2 text-xs">
          <ClassificationBadge classification={message.classification} />
          {message.confidence != null ? (
            <span className="text-[var(--muted)]">conf {Math.round(message.confidence * 100)}%</span>
          ) : null}
          <span className="text-[var(--muted)]">·</span>
          <span className="text-[var(--muted)]">{message.contactName ?? "(unknown)"} · {message.channel}</span>
          <span className="ml-auto text-[var(--muted)]">{new Date(message.createdAt).toLocaleString()}</span>
        </div>
        <p className="text-sm whitespace-pre-wrap">{message.rawText}</p>
      </div>

      {flags.length > 0 ? (
        <div className="rounded-lg border-2 border-red-400 bg-red-50 dark:bg-red-950/20 p-4 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-red-700 dark:text-red-300 font-semibold text-sm">⚠ Scam patterns detected</span>
          </div>
          <ul className="text-sm text-red-900 dark:text-red-200 space-y-1">
            {flags.map((f) => (
              <li key={f}>
                <strong className="font-mono">{f}</strong> — {SCAM_FLAG_LABELS[f] ?? "suspicious pattern."}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <button
          onClick={() => setShowReasoning((s) => !s)}
          className="text-xs text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          {showReasoning ? "▾" : "▸"} Agent reasoning
        </button>
        {showReasoning && message.reasoning ? (
          <div className="mt-2 rounded-md border border-[var(--border)] p-3 text-sm whitespace-pre-wrap text-[var(--muted)]">
            {message.reasoning}
          </div>
        ) : null}
      </div>

      <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium">Draft reply</div>
          <span className="text-xs text-[var(--muted)]">status: {status}</span>
        </div>
        <textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={6}
          className="w-full rounded-md border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
          disabled={status === "sent" || status === "rejected"}
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        {confirmingScam ? (
          <div className="rounded-md bg-amber-100 dark:bg-amber-950/30 border border-amber-400 p-3 text-sm space-y-2">
            <p className="font-medium">This message has scam flags. Are you sure you want to send a reply?</p>
            <div className="flex gap-2">
              <button onClick={approveAndCopy} disabled={busy !== null} className="rounded-md bg-red-600 text-white px-3 py-1.5 text-sm font-medium">
                Yes, send anyway
              </button>
              <button onClick={() => setConfirmingScam(false)} className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={approveAndCopy}
              disabled={busy !== null || status === "sent" || !reply.trim()}
              className="rounded-md bg-[var(--accent)] text-[var(--background)] px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              {copied ? "Copied!" : busy === "approve" ? "Saving…" : "Approve & Copy"}
            </button>
            <button
              onClick={saveEdit}
              disabled={busy !== null || status === "sent" || status === "rejected"}
              className="rounded-md border border-[var(--border)] px-3 py-2 text-sm disabled:opacity-50"
            >
              {busy === "save" ? "Saving…" : "Save edit"}
            </button>
            <button
              onClick={regenerate}
              disabled={busy !== null}
              className="rounded-md border border-[var(--border)] px-3 py-2 text-sm disabled:opacity-50"
            >
              {busy === "regen" ? "Regenerating…" : "Regenerate"}
            </button>
            <button
              onClick={reject}
              disabled={busy !== null || status === "rejected" || status === "sent"}
              className="ml-auto rounded-md border border-[var(--border)] text-red-700 px-3 py-2 text-sm disabled:opacity-50"
            >
              {busy === "reject" ? "Rejecting…" : "Reject"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
