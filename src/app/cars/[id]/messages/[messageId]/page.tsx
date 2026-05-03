import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { MessageDetail } from "@/components/MessageDetail";

export const dynamic = "force-dynamic";

export default async function MessageDetailPage({ params }: { params: Promise<{ id: string; messageId: string }> }) {
  const { id, messageId } = await params;
  const message = await db.message.findUnique({
    where: { id: messageId },
    include: { car: true, contact: true },
  });
  if (!message || message.carId !== id) notFound();
  const carTitle = [message.car.year, message.car.make, message.car.model, message.car.trim].filter(Boolean).join(" ") || "Untitled car";

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Link href={`/cars/${id}/inbox`} className="text-sm text-[var(--muted)] hover:underline">← {carTitle} · Inbox</Link>
      </div>
      <MessageDetail
        carId={id}
        message={{
          id: message.id,
          contactName: message.contact?.name ?? null,
          channel: message.channel,
          rawText: message.rawText,
          classification: message.classification,
          confidence: message.confidence,
          scamFlags: message.scamFlags,
          reasoning: message.reasoning,
          draftReply: message.draftReply,
          finalReply: message.finalReply,
          status: message.status,
          createdAt: message.createdAt.toISOString(),
        }}
      />
    </div>
  );
}
