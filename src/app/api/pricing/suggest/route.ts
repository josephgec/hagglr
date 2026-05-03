import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { generateStructured, LlmError } from "@/lib/llm";
import { PricingSuggestion } from "@/lib/schemas";
import { pricingSystemPrompt, pricingUserPrompt } from "@/prompts/pricing";

const Input = z.object({
  carId: z.string(),
  pastedComps: z.string().default(""),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const parsed = Input.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }
  const car = await db.car.findUnique({ where: { id: parsed.data.carId } });
  if (!car) return NextResponse.json({ error: "car not found" }, { status: 404 });

  try {
    const result = await generateStructured({
      endpoint: "/api/pricing/suggest",
      schema: PricingSuggestion,
      system: pricingSystemPrompt(),
      user: pricingUserPrompt(car, parsed.data.pastedComps),
      temperature: 0.2,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof LlmError) {
      return NextResponse.json({ error: err.message }, { status: 502 });
    }
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
