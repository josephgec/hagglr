import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { InboxClient } from "@/components/InboxClient";

export const dynamic = "force-dynamic";

export default async function InboxPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const car = await db.car.findUnique({ where: { id } });
  if (!car) notFound();
  const messages = await db.message.findMany({
    where: { carId: id },
    include: { contact: true },
    orderBy: { createdAt: "desc" },
  });
  const title = [car.year, car.make, car.model, car.trim].filter(Boolean).join(" ") || "Untitled car";

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Link href={`/cars/${id}`} className="text-sm text-[var(--muted)] hover:underline">← {title}</Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">Inbox</h1>
        <p className="text-sm text-[var(--muted)]">
          Paste an inbound buyer message; the agent will classify it, flag scams, and draft a reply for you to approve.
        </p>
      </div>
      <InboxClient carId={id} initialMessages={messages.map((m) => ({
        id: m.id,
        contactName: m.contact?.name ?? null,
        channel: m.channel,
        classification: m.classification,
        rawText: m.rawText,
        status: m.status,
        scamFlags: m.scamFlags,
        createdAt: m.createdAt.toISOString(),
      }))} />
    </div>
  );
}
