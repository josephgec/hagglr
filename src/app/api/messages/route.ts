import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { generateStructured, LlmError } from "@/lib/llm";
import { MessageAnalysis } from "@/lib/schemas";
import { messageSystemPrompt, messageUserPrompt } from "@/prompts/messages";

const Input = z.object({
  carId: z.string(),
  channel: z.enum(["email", "sms", "marketplace", "other"]).default("other"),
  contactName: z.string().nullish(),
  rawText: z.string().min(1),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const parsed = Input.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }

  const car = await db.car.findUnique({ where: { id: parsed.data.carId } });
  if (!car) return NextResponse.json({ error: "car not found" }, { status: 404 });

  let contactId: string | null = null;
  if (parsed.data.contactName?.trim()) {
    const contact = await db.contact.create({ data: { name: parsed.data.contactName.trim() } });
    contactId = contact.id;
  }

  // Save the inbound message first so it's persisted even if the LLM call fails.
  const message = await db.message.create({
    data: {
      carId: car.id,
      contactId,
      direction: "in",
      channel: parsed.data.channel,
      rawText: parsed.data.rawText,
      status: "pending",
    },
  });

  try {
    const analysis = await generateStructured({
      endpoint: "/api/messages",
      schema: MessageAnalysis,
      system: messageSystemPrompt(car),
      user: messageUserPrompt({
        rawText: parsed.data.rawText,
        channel: parsed.data.channel,
        senderName: parsed.data.contactName,
      }),
      temperature: 0.3,
    });

    const updated = await db.message.update({
      where: { id: message.id },
      data: {
        classification: analysis.classification,
        confidence: analysis.confidence,
        scamFlags: JSON.stringify(analysis.scam_flags),
        reasoning: analysis.reasoning + (analysis.draft_reply_notes ? `\n\nNotes: ${analysis.draft_reply_notes}` : ""),
        draftReply: analysis.draft_reply,
      },
    });
    return NextResponse.json({ message: updated, analysis }, { status: 201 });
  } catch (err) {
    const errMsg = err instanceof LlmError ? err.message : "analysis failed";
    // Keep the message but surface the error so the user can retry analysis.
    return NextResponse.json(
      { message, error: errMsg },
      { status: 502 },
    );
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const carId = searchParams.get("carId");
  if (!carId) return NextResponse.json({ error: "carId required" }, { status: 400 });
  const messages = await db.message.findMany({
    where: { carId },
    include: { contact: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(messages);
}
