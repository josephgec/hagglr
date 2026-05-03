import { z } from "zod";

export const PricingSuggestion = z.object({
  suggestedAsking: z.number().int().nullable(),
  range: z
    .object({ low: z.number().int(), high: z.number().int() })
    .nullable(),
  reasoning: z.string(),
  missingInfo: z.array(z.string()),
  confidence: z.enum(["low", "medium", "high"]),
});
export type PricingSuggestion = z.infer<typeof PricingSuggestion>;

export const ScamFlag = z.enum([
  "overpayment_offer",
  "shipper_pickup",
  "out_of_state_cashier_check",
  "refuses_inspection",
  "manufactured_urgency",
  "off_platform_immediately",
  "generic_copy_paste",
  "unusual_payment_method",
  "other",
]);
export type ScamFlag = z.infer<typeof ScamFlag>;

export const Classification = z.enum([
  "serious_buyer",
  "lowballer",
  "dealer",
  "tire_kicker",
  "scam",
  "unclear",
]);
export type Classification = z.infer<typeof Classification>;

export const MessageAnalysis = z.object({
  classification: Classification,
  confidence: z.number().min(0).max(1),
  scam_flags: z.array(ScamFlag),
  reasoning: z.string(),
  draft_reply: z.string(),
  draft_reply_notes: z.string(),
});
export type MessageAnalysis = z.infer<typeof MessageAnalysis>;
