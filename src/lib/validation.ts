import { z } from "zod";

const optionalNullableInt = z
  .union([z.number().int(), z.string()])
  .nullish()
  .transform((v) => {
    if (v === null || v === undefined || v === "") return null;
    const n = typeof v === "string" ? Number(v) : v;
    return Number.isFinite(n) ? Math.trunc(n) : null;
  });

const optionalString = z
  .string()
  .nullish()
  .transform((v) => (v && v.trim() ? v.trim() : null));

export const CarInput = z.object({
  vin: optionalString,
  year: optionalNullableInt,
  make: optionalString,
  model: optionalString,
  trim: optionalString,
  mileage: optionalNullableInt,
  color: optionalString,
  conditionNotes: optionalString,
  askingPrice: optionalNullableInt,
  priceFloor: optionalNullableInt,
  photos: optionalString, // JSON-stringified array
  status: z.enum(["active", "sold", "paused"]).optional(),
});

export type CarInput = z.infer<typeof CarInput>;

export const VinDecodeInput = z.object({
  vin: z.string().min(1),
});
