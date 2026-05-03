import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PricingPanel } from "@/components/PricingPanel";

export const dynamic = "force-dynamic";

export default async function PricingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const car = await db.car.findUnique({ where: { id } });
  if (!car) notFound();
  const title = [car.year, car.make, car.model, car.trim].filter(Boolean).join(" ") || "Untitled car";

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Link href={`/cars/${id}`} className="text-sm text-[var(--muted)] hover:underline">← {title}</Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">Pricing</h1>
        <p className="text-sm text-[var(--muted)]">
          Paste 3–5 comparable listings (price, year, mileage, condition, link). The model uses ONLY what you paste — no training-data guesses.
        </p>
      </div>
      <PricingPanel carId={id} car={car} />
    </div>
  );
}
