import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const cars = await db.car.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { messages: true } },
      messages: { where: { status: "pending" }, select: { id: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Your cars</h1>
          <p className="text-sm text-[var(--muted)]">Add a car, then paste in buyer messages to triage.</p>
        </div>
        <Link
          href="/cars/new"
          className="rounded-md bg-[var(--accent)] text-[var(--background)] px-3 py-1.5 text-sm font-medium"
        >
          Add car
        </Link>
      </div>

      {cars.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border)] p-10 text-center">
          <p className="text-sm text-[var(--muted)]">
            No cars yet. <Link href="/cars/new" className="underline">Add your first one</Link>.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {cars.map((c) => {
            const title = [c.year, c.make, c.model, c.trim].filter(Boolean).join(" ") || "Untitled car";
            const pending = c.messages.length;
            return (
              <li key={c.id}>
                <Link
                  href={`/cars/${c.id}`}
                  className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-3 hover:border-[var(--foreground)]/30"
                >
                  <div>
                    <div className="font-medium">{title}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {c.mileage ? `${c.mileage.toLocaleString()} mi` : "mileage tbd"}
                      {c.askingPrice ? ` · $${c.askingPrice.toLocaleString()}` : ""}
                      {c.status !== "active" ? ` · ${c.status}` : ""}
                    </div>
                  </div>
                  <div className="text-xs text-right">
                    <div>{c._count.messages} msgs</div>
                    {pending > 0 ? (
                      <div className="text-amber-600 font-medium">{pending} pending</div>
                    ) : (
                      <div className="text-[var(--muted)]">none pending</div>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
