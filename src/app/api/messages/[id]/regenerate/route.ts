import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateStructured, LlmError } from "@/lib/llm";
import { MessageAnalysis } from "@/lib/schemas";
import { messageSystemPrompt, messageUserPrompt } from "@/prompts/messages";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const message = await db.message.findUnique({
    where: { id },
    include: { car: true, contact: true },
  });
  if (!message) return NextResponse.json({ error: "not found" }, { status: 404 });

  try {
    const analysis = await generateStructured({
      endpoint: "/api/messages/[id]/regenerate",
      schema: MessageAnalysis,
      system: messageSystemPrompt(message.car),
      user: messageUserPrompt({
        rawText: message.rawText,
        channel: message.channel,
        senderName: message.contact?.name,
      }),
      temperature: 0.4,
    });
    const updated = await db.message.update({
      where: { id },
      data: {
        classification: analysis.classification,
        confidence: analysis.confidence,
        scamFlags: JSON.stringify(analysis.scam_flags),
        reasoning: analysis.reasoning + (analysis.draft_reply_notes ? `\n\nNotes: ${analysis.draft_reply_notes}` : ""),
        draftReply: analysis.draft_reply,
      },
    });
    return NextResponse.json({ message: updated, analysis });
  } catch (err) {
    if (err instanceof LlmError) {
      return NextResponse.json({ error: err.message }, { status: 502 });
    }
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
