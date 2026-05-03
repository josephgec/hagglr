import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function parsePhotos(json: string | null): string[] {
  if (!json) return [];
  try {
    const arr = JSON.parse(json) as unknown;
    return Array.isArray(arr) ? (arr as string[]) : [];
  } catch {
    return [];
  }
}

export default async function CarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const car = await db.car.findUnique({
    where: { id },
    include: { _count: { select: { messages: true } } },
  });
  if (!car) notFound();
  const title = [car.year, car.make, car.model, car.trim].filter(Boolean).join(" ") || "Untitled car";
  const photos = parsePhotos(car.photos);
  const pending = await db.message.count({ where: { carId: id, status: "pending" } });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-[var(--muted)]">
            {car.vin ? <span className="font-mono">{car.vin}</span> : "no VIN"}
            {car.mileage ? ` · ${car.mileage.toLocaleString()} mi` : ""}
            {car.color ? ` · ${car.color}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/cars/${id}/edit`} className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm">Edit</Link>
          <Link href={`/cars/${id}/pricing`} className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm">Pricing</Link>
          <Link href={`/cars/${id}/inbox`} className="rounded-md bg-[var(--accent)] text-[var(--background)] px-3 py-1.5 text-sm font-medium">
            Inbox {pending > 0 ? <span className="ml-1 rounded-full bg-amber-500 text-white px-1.5 py-0.5 text-[10px]">{pending}</span> : null}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Stat label="Asking" value={car.askingPrice ? `$${car.askingPrice.toLocaleString()}` : "—"} />
        <Stat label="Floor (private)" value={car.priceFloor ? `$${car.priceFloor.toLocaleString()}` : "—"} />
        <Stat label="Status" value={car.status} />
      </div>

      {car.conditionNotes ? (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--muted)] mb-2">Condition notes</div>
          <p className="text-sm whitespace-pre-wrap">{car.conditionNotes}</p>
        </div>
      ) : null}

      {photos.length > 0 ? (
        <div className="grid grid-cols-3 gap-3">
          {photos.map((url, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={url} alt={`photo ${i + 1}`} className="rounded-lg border border-[var(--border)] aspect-video object-cover" />
          ))}
        </div>
      ) : null}

      <div className="text-xs text-[var(--muted)]">
        {car._count.messages} total messages · added {car.createdAt.toLocaleDateString()}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4">
      <div className="text-xs uppercase tracking-wide text-[var(--muted)]">{label}</div>
      <div className="text-lg font-medium mt-1">{value}</div>
    </div>
  );
}
