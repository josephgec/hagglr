import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { CarForm } from "@/components/CarForm";

export const dynamic = "force-dynamic";

export default async function EditCarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const car = await db.car.findUnique({ where: { id } });
  if (!car) notFound();

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">Edit car</h1>
      <CarForm initial={car} />
    </div>
  );
}
