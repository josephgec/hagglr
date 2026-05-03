import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

const PatchInput = z.object({
  draftReply: z.string().optional(),
  finalReply: z.string().optional(),
  status: z.enum(["pending", "approved", "sent", "rejected"]).optional(),
});

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const message = await db.message.findUnique({
    where: { id },
    include: { car: true, contact: true },
  });
  if (!message) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(message);
}

export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = PatchInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }
  const message = await db.message.update({ where: { id }, data: parsed.data });
  return NextResponse.json(message);
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  await db.message.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
