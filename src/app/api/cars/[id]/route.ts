import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { CarInput } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const car = await db.car.findUnique({ where: { id } });
  if (!car) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(car);
}

export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = CarInput.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }
  const car = await db.car.update({ where: { id }, data: parsed.data });
  return NextResponse.json(car);
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  await db.message.deleteMany({ where: { carId: id } });
  await db.car.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
