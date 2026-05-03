import { NextResponse } from "next/server";
import { decodeVin } from "@/lib/nhtsa";
import { VinDecodeInput } from "@/lib/validation";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const parsed = VinDecodeInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }
  const vin = parsed.data.vin.trim().toUpperCase();
  if (vin.length !== 17) {
    return NextResponse.json({ error: "VIN must be exactly 17 characters" }, { status: 400 });
  }
  try {
    const decoded = await decodeVin(vin);
    return NextResponse.json(decoded);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "decode failed" },
      { status: 502 },
    );
  }
}
