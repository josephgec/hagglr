import { CarForm } from "@/components/CarForm";

export default function NewCarPage() {
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add a car</h1>
        <p className="text-sm text-[var(--muted)]">
          Enter the VIN to auto-fill year/make/model from the NHTSA database, then fill in the rest.
        </p>
      </div>
      <CarForm />
    </div>
  );
}
