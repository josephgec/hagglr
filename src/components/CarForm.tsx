"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Car = {
  id?: string;
  vin: string | null;
  year: number | null;
  make: string | null;
  model: string | null;
  trim: string | null;
  mileage: number | null;
  color: string | null;
  conditionNotes: string | null;
  askingPrice: number | null;
  priceFloor: number | null;
  photos: string | null;
  status?: string;
};

const empty: Car = {
  vin: "",
  year: null,
  make: "",
  model: "",
  trim: "",
  mileage: null,
  color: "",
  conditionNotes: "",
  askingPrice: null,
  priceFloor: null,
  photos: "",
};

function photosToText(json: string | null): string {
  if (!json) return "";
  try {
    const arr = JSON.parse(json) as unknown;
    return Array.isArray(arr) ? arr.join("\n") : "";
  } catch {
    return "";
  }
}

function photosFromText(text: string): string | null {
  const urls = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  return urls.length ? JSON.stringify(urls) : null;
}

export function CarForm({ initial }: { initial?: Car }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [decoding, setDecoding] = useState(false);
  const [decodeError, setDecodeError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [form, setForm] = useState<Car>(initial ?? empty);
  const [photosText, setPhotosText] = useState(photosToText(initial?.photos ?? null));

  const isEdit = Boolean(initial?.id);

  function set<K extends keyof Car>(k: K, v: Car[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function handleVinBlur() {
    const vin = (form.vin ?? "").trim().toUpperCase();
    if (vin.length !== 17) return;
    setDecodeError(null);
    setDecoding(true);
    try {
      const res = await fetch("/api/vin-decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "decode failed");
      setForm((f) => ({
        ...f,
        vin,
        year: data.year ?? f.year,
        make: data.make ?? f.make,
        model: data.model ?? f.model,
        trim: data.trim ?? f.trim,
      }));
    } catch (e) {
      setDecodeError(e instanceof Error ? e.message : "decode failed");
    } finally {
      setDecoding(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    const payload = {
      ...form,
      photos: photosFromText(photosText),
    };
    startTransition(async () => {
      try {
        const url = isEdit ? `/api/cars/${initial!.id}` : "/api/cars";
        const method = isEdit ? "PATCH" : "POST";
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "save failed");
        router.push(`/cars/${data.id}`);
        router.refresh();
      } catch (e) {
        setSaveError(e instanceof Error ? e.message : "save failed");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Section title="VIN">
        <div className="flex gap-3 items-start">
          <Field
            label="VIN (17 chars)"
            value={form.vin ?? ""}
            onChange={(v) => set("vin", v)}
            onBlur={handleVinBlur}
            placeholder="e.g. 1HGCM82633A004352"
            mono
            className="flex-1"
            maxLength={17}
          />
          <div className="text-xs text-[var(--muted)] pt-7 w-32">
            {decoding ? "decoding…" : decodeError ? <span className="text-red-600">{decodeError}</span> : "auto-fills below"}
          </div>
        </div>
      </Section>

      <Section title="Vehicle">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Year" type="number" value={form.year?.toString() ?? ""} onChange={(v) => set("year", v ? Number(v) : null)} />
          <Field label="Make" value={form.make ?? ""} onChange={(v) => set("make", v)} />
          <Field label="Model" value={form.model ?? ""} onChange={(v) => set("model", v)} />
          <Field label="Trim" value={form.trim ?? ""} onChange={(v) => set("trim", v)} />
          <Field label="Mileage" type="number" value={form.mileage?.toString() ?? ""} onChange={(v) => set("mileage", v ? Number(v) : null)} />
          <Field label="Color" value={form.color ?? ""} onChange={(v) => set("color", v)} />
        </div>
      </Section>

      <Section title="Condition">
        <Field
          label="Condition notes"
          textarea
          rows={4}
          value={form.conditionNotes ?? ""}
          onChange={(v) => set("conditionNotes", v)}
          placeholder="Honest description: scratches, dings, service history, mods, anything a buyer would ask about."
        />
      </Section>

      <Section title="Pricing">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Asking price ($)" type="number" value={form.askingPrice?.toString() ?? ""} onChange={(v) => set("askingPrice", v ? Number(v) : null)} />
          <Field
            label="Price floor ($, internal)"
            type="number"
            value={form.priceFloor?.toString() ?? ""}
            onChange={(v) => set("priceFloor", v ? Number(v) : null)}
            help="Never shown to buyers. Used by the agent for negotiation guidance later."
          />
        </div>
      </Section>

      <Section title="Photos">
        <Field
          label="Photo URLs (one per line)"
          textarea
          rows={4}
          value={photosText}
          onChange={setPhotosText}
          placeholder="https://i.imgur.com/abc.jpg&#10;https://i.imgur.com/def.jpg"
        />
      </Section>

      {saveError ? <p className="text-sm text-red-600">{saveError}</p> : null}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-[var(--accent)] text-[var(--background)] px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {pending ? "Saving…" : isEdit ? "Save changes" : "Add car"}
        </button>
        {isEdit ? (
          <button
            type="button"
            onClick={() => router.push(`/cars/${initial!.id}`)}
            className="rounded-md border border-[var(--border)] px-4 py-2 text-sm"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-medium uppercase tracking-wide text-[var(--muted)]">{title}</h2>
      {children}
    </div>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  type?: string;
  textarea?: boolean;
  rows?: number;
  placeholder?: string;
  help?: string;
  mono?: boolean;
  className?: string;
  maxLength?: number;
};

function Field({ label, value, onChange, onBlur, type, textarea, rows, placeholder, help, mono, className, maxLength }: FieldProps) {
  const cls = `w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--foreground)]/40 ${mono ? "font-mono" : ""}`;
  return (
    <label className={`block ${className ?? ""}`}>
      <div className="text-xs font-medium mb-1">{label}</div>
      {textarea ? (
        <textarea
          className={cls}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          rows={rows ?? 3}
          placeholder={placeholder}
        />
      ) : (
        <input
          className={cls}
          type={type ?? "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          maxLength={maxLength}
        />
      )}
      {help ? <div className="text-xs text-[var(--muted)] mt-1">{help}</div> : null}
    </label>
  );
}
