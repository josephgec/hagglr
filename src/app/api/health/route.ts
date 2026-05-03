import { NextResponse } from "next/server";
import { checkOllama } from "@/lib/llm";

export async function GET() {
  const health = await checkOllama();
  if (!health.ok) {
    return NextResponse.json(
      {
        ok: false,
        host: health.host,
        model: health.model,
        error: health.error,
        hint: "Is Ollama running? Try `ollama serve` or open the Ollama desktop app.",
      },
      { status: 503 },
    );
  }
  if (!health.modelAvailable) {
    return NextResponse.json(
      {
        ok: false,
        host: health.host,
        model: health.model,
        modelAvailable: false,
        hint: `Model '${health.model}' is not pulled. Run: ollama pull ${health.model}`,
      },
      { status: 503 },
    );
  }
  return NextResponse.json(health);
}
