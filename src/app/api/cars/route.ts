import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { CarInput } from "@/lib/validation";

export async function GET() {
  const cars = await db.car.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(cars);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const parsed = CarInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }
  const car = await db.car.create({ data: parsed.data });
  return NextResponse.json(car, { status: 201 });
}
