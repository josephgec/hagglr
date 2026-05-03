import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  // Idempotent: if a demo car already exists, skip.
  const existing = await db.car.findFirst({ where: { vin: "1HGCM82633A004352" } });
  if (existing) {
    console.log("Seed: demo car already present, skipping.");
    return;
  }

  const car = await db.car.create({
    data: {
      vin: "1HGCM82633A004352",
      year: 2003,
      make: "Honda",
      model: "Accord",
      trim: "EX-V6",
      mileage: 142000,
      color: "Silver",
      conditionNotes: "Clean title, regular maintenance, AC blows cold. Minor scratches on rear bumper, small dent on driver door. Tires have ~30% left. Recently replaced timing belt and water pump.",
      askingPrice: 4500,
      priceFloor: 3800,
      status: "active",
    },
  });
  console.log(`Seed: created demo car ${car.id} (${car.year} ${car.make} ${car.model})`);

  const samples: Array<{ contactName: string; channel: string; rawText: string }> = [
    {
      contactName: "Maria",
      channel: "marketplace",
      rawText: "Hey is the Accord still available? I'm in town this weekend and would love to come check it out Saturday morning if it works for you.",
    },
    {
      contactName: "Dan",
      channel: "marketplace",
      rawText: "$2800 cash today, can pick up in an hour.",
    },
    {
      contactName: "buyer_001",
      channel: "email",
      rawText: "Greetings, I am interested in your vehicle. I am ready to purchase today and will pay your full asking price. Please contact me at fastdeal2024@protonmail.com so we can arrange shipping. I will mail a cashier's check.",
    },
  ];

  for (const s of samples) {
    const contact = await db.contact.create({ data: { name: s.contactName } });
    await db.message.create({
      data: {
        carId: car.id,
        contactId: contact.id,
        direction: "in",
        channel: s.channel,
        rawText: s.rawText,
        status: "pending",
      },
    });
  }
  console.log(`Seed: created ${samples.length} sample messages (analysis pending — open the inbox to triage).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
