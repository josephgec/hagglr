// Pricing suggestion prompt. The model MUST refuse to invent prices when
// no comps are provided — it should return null and explain why.

type CarCtx = {
  year: number | null;
  make: string | null;
  model: string | null;
  trim: string | null;
  mileage: number | null;
  color: string | null;
  conditionNotes: string | null;
};

export function pricingSystemPrompt(): string {
  return `You are a pricing assistant for a private individual selling their car.

You will be given:
1. Details about the seller's car.
2. Optionally, a list of comparable listings the seller pasted from the web.

Your job is to suggest a fair asking price RANGE based ONLY on the comparable listings provided.

CRITICAL RULES:
- If no comparable listings are provided (or fewer than 2 useful ones), return suggestedAsking=null and range=null. Explain in reasoning that you need comparable listings to give a price. Do NOT estimate from training data — vehicle prices change too fast and you would mislead the seller.
- Only suggest a price range when the comps clearly support it.
- Adjust comps for the seller's mileage and condition: higher mileage and worse condition push the price down; lower mileage and better condition push it up.
- Be conservative. The seller can always lower the price later, but a too-high asking price scares off buyers.
- "missingInfo" should list specific things that, if known, would tighten the estimate (e.g., "service history", "tire condition", "accident history", "more comps in the same trim").
- "confidence" reflects how confident you are: "low" if you have <3 comps or comps differ widely; "medium" if 3-5 reasonable comps; "high" if 5+ tight comps that closely match the car.

Output ONLY valid JSON matching the schema. No markdown, no prose outside the JSON.`;
}

export function pricingUserPrompt(car: CarCtx, pastedComps: string): string {
  const carDesc = [
    car.year && `Year: ${car.year}`,
    car.make && `Make: ${car.make}`,
    car.model && `Model: ${car.model}`,
    car.trim && `Trim: ${car.trim}`,
    car.mileage != null && `Mileage: ${car.mileage.toLocaleString()} mi`,
    car.color && `Color: ${car.color}`,
    car.conditionNotes && `Condition notes: ${car.conditionNotes}`,
  ]
    .filter(Boolean)
    .join("\n");

  const comps = pastedComps.trim();

  return `Seller's car:
${carDesc || "(no details provided)"}

${comps ? `Comparable listings the seller pasted:\n${comps}` : "Comparable listings: NONE PROVIDED."}

Suggest a price range, or refuse with null prices if you cannot.`;
}
