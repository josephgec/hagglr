// NHTSA vPIC VIN decode — free, no key.
// https://vpic.nhtsa.dot.gov/api/

export type VinDecode = {
  vin: string;
  year: number | null;
  make: string | null;
  model: string | null;
  trim: string | null;
  bodyClass: string | null;
  vehicleType: string | null;
  errorCode: string | null;
  errorText: string | null;
};

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function decodeVin(vin: string): Promise<VinDecode> {
  const trimmed = vin.trim().toUpperCase();
  if (trimmed.length !== 17) throw new Error("VIN must be exactly 17 characters");
  const url = `https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues/${encodeURIComponent(trimmed)}?format=json`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`NHTSA decode failed: HTTP ${res.status}`);
  const data = (await res.json()) as { Results?: Array<Record<string, string>> };
  const r = data.Results?.[0] ?? {};
  const yearRaw = r.ModelYear?.trim() || "";
  const year = /^\d{4}$/.test(yearRaw) ? Number(yearRaw) : null;
  const make = r.Make?.trim() ? titleCase(r.Make.trim()) : null;
  const model = r.Model?.trim() || null;
  return {
    vin: trimmed,
    year,
    make,
    model,
    trim: r.Trim?.trim() || null,
    bodyClass: r.BodyClass?.trim() || null,
    vehicleType: r.VehicleType?.trim() || null,
    errorCode: r.ErrorCode?.trim() || null,
    errorText: r.ErrorText?.trim() || null,
  };
}
