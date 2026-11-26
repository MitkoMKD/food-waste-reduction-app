import { count } from "drizzle-orm";
import { db } from "./index";
import {
  users,
  businesses,
  packages,
  orders,
  payments,
  ratings,
} from "./schema";
import { hashPassword } from "@/infrastructure/auth/jwt";

let seedPromise: Promise<void> | null = null;

export async function ensureSeedData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedIfEmpty().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeedIfEmpty(): Promise<void> {
  const existingUsers = await db.select({ value: count() }).from(users);
  if ((existingUsers[0]?.value ?? 0) > 0) {
    return;
  }

  const customerHash = await hashPassword("Customer123!");
  const bakeryHash = await hashPassword("Bakery123!");

  // 1. Seed Users (Customer & Business owners)
  const insertedUsers = await db
    .insert(users)
    .values([
      {
        name: "Ana Petrovska",
        email: "ana@crumbsave.app",
        role: "Customer",
        passwordHash: customerHash,
        phone: "+389 70 245 810",
        city: "Skopje",
      },
      {
        name: "Marko Ilievski",
        email: "marko@crumbsave.app",
        role: "Customer",
        passwordHash: customerHash,
        phone: "+389 71 390 112",
        city: "Ohrid",
      },
      {
        name: "Elena Stojanova",
        email: "bakery@crumbsave.app",
        role: "Business",
        passwordHash: bakeryHash,
        phone: "+389 70 881 420",
        city: "Skopje",
      },
      {
        name: "Stefan Trajkovski",
        email: "kroasan@crumbsave.app",
        role: "Business",
        passwordHash: bakeryHash,
        phone: "+389 72 511 904",
        city: "Skopje",
      },
      {
        name: "Maja Kostova",
        email: "slatka@crumbsave.app",
        role: "Business",
        passwordHash: bakeryHash,
        phone: "+389 75 604 331",
        city: "Ohrid",
      },
      {
        name: "Bojan Dimitrov",
        email: "zlatno@crumbsave.app",
        role: "Business",
        passwordHash: bakeryHash,
        phone: "+389 70 913 778",
        city: "Bitola",
      },
      {
        name: "Drita Aliu",
        email: "linenrye@crumbsave.app",
        role: "Business",
        passwordHash: bakeryHash,
        phone: "+389 71 422 650",
        city: "Tetovo",
      },
    ])
    .returning();

  const [ana, marko, elena, stefan, maja, bojan, drita] = insertedUsers;

  // 2. Seed Bakeries (Businesses)
  const insertedBusinesses = await db
    .insert(businesses)
    .values([
      {
        ownerUserId: elena.id,
        name: "Pekara Žito & Kvas",
        city: "Skopje",
        address: "Bul. Partizanski Odredi 42, Centar",
        contact: "+389 2 321 4455",
        workingHours: "06:30 – 21:00",
        commissionRate: 15,
        status: "Active",
        description:
          "Slow-fermented 24-hour sourdough loaves, stone-milled rye bread, and warm evening bakery surprise bags.",
        imageUrl: "/images/pkg-bread.jpg",
      },
      {
        ownerUserId: stefan.id,
        name: "Kroasan Artisans",
        city: "Skopje",
        address: "Ul. Leninova 19, Debar Maalo",
        contact: "+389 2 311 8902",
        workingHours: "07:00 – 20:30",
        commissionRate: 15,
        status: "Active",
        description:
          "French-butter laminated croissants, cardamom knots, and handcrafted flaky pastries baked fresh every morning.",
        imageUrl: "/images/pkg-pastry.jpg",
      },
      {
        ownerUserId: maja.id,
        name: "Slatka Fura Patisserie",
        city: "Ohrid",
        address: "Ul. Sveti Kliment Ohridski 14",
        contact: "+389 46 262 710",
        workingHours: "08:00 – 21:30",
        commissionRate: 12,
        status: "Active",
        description:
          "Lakeside artisan patisserie rescuing fruit danishes, cinnamon rolls, and vanilla custard tarts each evening.",
        imageUrl: "/images/pkg-sweets.jpg",
      },
      {
        ownerUserId: bojan.id,
        name: "Zlatno Klasje Bakery",
        city: "Bitola",
        address: "Shirok Sokak 58",
        contact: "+389 47 224 590",
        workingHours: "06:00 – 20:00",
        commissionRate: 14,
        status: "Active",
        description:
          "Traditional Balkan burek, sesame simit rings, and hearth-baked country bread saved from end-of-day waste.",
        imageUrl: "/images/pkg-burek.jpg",
      },
      {
        ownerUserId: drita.id,
        name: "Linen & Rye Bakehouse",
        city: "Tetovo",
        address: "Bul. Ilindenska 84",
        contact: "+389 44 335 120",
        workingHours: "07:00 – 21:00",
        commissionRate: 15,
        status: "Active",
        description:
          "Crispy seeded baguettes, rosemary focaccia, and olive oil flatbreads packaged warm before closing.",
        imageUrl: "/images/pkg-baguette.jpg",
      },
    ])
    .returning();

  const [zito, kroasan, slatka, zlatno, linen] = insertedBusinesses;

  // 3. Seed Surplus Packages
  const insertedPackages = await db
    .insert(packages)
    .values([
      {
        businessId: zito.id,
        title: "Artisan Sourdough & Country Loaf Bag",
        description:
          "Includes 1 full rustic sourdough boule, 1 seeded rye half-loaf, and 3 crusty dinner rolls baked this morning.",
        category: "Bread",
        price: 11.5,
        discountPrice: 4.2,
        pickupStart: "19:00",
        pickupEnd: "21:00",
        pickupTime: "Today 19:00 – 21:00",
        quantity: 4,
        initialQuantity: 6,
        status: "Available",
        imageUrl: "/images/pkg-bread.jpg",
      },
      {
        businessId: zito.id,
        title: "Warm Burek & Sesame Simit Duo",
        description:
          "Two crispy spinach-cheese burek quarters plus two sesame-crusted simit rings from the afternoon oven batch.",
        category: "Pastry",
        price: 8.0,
        discountPrice: 3.1,
        pickupStart: "18:00",
        pickupEnd: "20:00",
        pickupTime: "Today 18:00 – 20:00",
        quantity: 3,
        initialQuantity: 5,
        status: "Available",
        imageUrl: "/images/pkg-burek.jpg",
      },
      {
        businessId: kroasan.id,
        title: "Golden Butter Croissant Surprise Box",
        description:
          "A curated box of 4–5 laminated French butter croissants, pain au chocolat, and pistachio escargots.",
        category: "Pastry",
        price: 14.0,
        discountPrice: 4.9,
        pickupStart: "18:30",
        pickupEnd: "20:30",
        pickupTime: "Today 18:30 – 20:30",
        quantity: 2,
        initialQuantity: 5,
        status: "Available",
        imageUrl: "/images/pkg-pastry.jpg",
      },
      {
        businessId: kroasan.id,
        title: "French Baguette & Focaccia Bundle",
        description:
          "Two crusty traditional baguettes plus generous sea-salt rosemary focaccia squares for tonight's dinner.",
        category: "Bread",
        price: 9.5,
        discountPrice: 3.5,
        pickupStart: "19:00",
        pickupEnd: "20:30",
        pickupTime: "Today 19:00 – 20:30",
        quantity: 5,
        initialQuantity: 5,
        status: "Available",
        imageUrl: "/images/pkg-baguette.jpg",
      },
      {
        businessId: slatka.id,
        title: "Evening Patisserie Sweets Box",
        description:
          "Assorted glazed cinnamon rolls, wild berry danishes, and apricot strudel slices boxed fresh at closing.",
        category: "Sweets",
        price: 13.5,
        discountPrice: 4.5,
        pickupStart: "19:30",
        pickupEnd: "21:30",
        pickupTime: "Today 19:30 – 21:30",
        quantity: 3,
        initialQuantity: 6,
        status: "Available",
        imageUrl: "/images/pkg-sweets.jpg",
      },
      {
        businessId: slatka.id,
        title: "Morning Brioche & Tartlet Rescue",
        description:
          "Vanilla custard tartlets, lemon curd brioche, and chocolate hazelnut swirls saved from our showcase.",
        category: "Sweets",
        price: 10.0,
        discountPrice: 3.6,
        pickupStart: "18:00",
        pickupEnd: "20:00",
        pickupTime: "Today 18:00 – 20:00",
        quantity: 4,
        initialQuantity: 4,
        status: "Available",
        imageUrl: "/images/pkg-sweets.jpg",
      },
      {
        businessId: zlatno.id,
        title: "Shirok Sokak Burek & Pastry Pack",
        description:
          "Generous selection of flaky cheese phyllo pastries, savory mini pies, and sesame bagels.",
        category: "Pastry",
        price: 9.0,
        discountPrice: 3.2,
        pickupStart: "18:00",
        pickupEnd: "20:00",
        pickupTime: "Today 18:00 – 20:00",
        quantity: 6,
        initialQuantity: 8,
        status: "Available",
        imageUrl: "/images/pkg-burek.jpg",
      },
      {
        businessId: zlatno.id,
        title: "Hearth Country Bread Family Bag",
        description:
          "Two family-sized hearth white & wholegrain loaves plus olive ciabatta rolls perfect for toast or freezing.",
        category: "Bread",
        price: 8.5,
        discountPrice: 2.9,
        pickupStart: "18:30",
        pickupEnd: "20:00",
        pickupTime: "Today 18:30 – 20:00",
        quantity: 3,
        initialQuantity: 4,
        status: "Available",
        imageUrl: "/images/pkg-bread.jpg",
      },
      {
        businessId: linen.id,
        title: "Rosemary Focaccia & Baguette Rescue",
        description:
          "Crispy baguettes, garlic-herb focaccia wedges, and multigrain rolls wrapped in rustic kraft paper.",
        category: "Bread",
        price: 10.5,
        discountPrice: 3.8,
        pickupStart: "19:00",
        pickupEnd: "21:00",
        pickupTime: "Today 19:00 – 21:00",
        quantity: 4,
        initialQuantity: 6,
        status: "Available",
        imageUrl: "/images/pkg-baguette.jpg",
      },
      {
        businessId: linen.id,
        title: "Honey Almond Croissant & Sweet Rolls",
        description:
          "Twice-baked almond croissants and warm spiced honey rolls ready for late-evening pickup.",
        category: "Sweets",
        price: 12.0,
        discountPrice: 4.4,
        pickupStart: "19:30",
        pickupEnd: "21:00",
        pickupTime: "Today 19:30 – 21:00",
        quantity: 2,
        initialQuantity: 3,
        status: "Available",
        imageUrl: "/images/pkg-pastry.jpg",
      },
    ])
    .returning();

  // 4. Seed Sample Orders & Payments
  const [pkgSourdough, pkgBurek, pkgCroissant, pkgSweets] = insertedPackages;

  const insertedOrders = await db
    .insert(orders)
    .values([
      {
        userId: ana.id,
        packageId: pkgSourdough.id,
        businessId: zito.id,
        quantity: 1,
        totalPrice: pkgSourdough.discountPrice,
        pickupCode: "CRUMB-742A",
        pickupStatus: "Reserved",
      },
      {
        userId: ana.id,
        packageId: pkgCroissant.id,
        businessId: kroasan.id,
        quantity: 1,
        totalPrice: pkgCroissant.discountPrice,
        pickupCode: "CRUMB-918K",
        pickupStatus: "PickedUp",
        pickedUpAt: new Date(Date.now() - 1000 * 60 * 60 * 20),
      },
      {
        userId: marko.id,
        packageId: pkgBurek.id,
        businessId: zito.id,
        quantity: 2,
        totalPrice: Number((pkgBurek.discountPrice * 2).toFixed(2)),
        pickupCode: "CRUMB-510M",
        pickupStatus: "PickedUp",
        pickedUpAt: new Date(Date.now() - 1000 * 60 * 60 * 44),
      },
      {
        userId: marko.id,
        packageId: pkgSweets.id,
        businessId: slatka.id,
        quantity: 1,
        totalPrice: pkgSweets.discountPrice,
        pickupCode: "CRUMB-305F",
        pickupStatus: "PickedUp",
        pickedUpAt: new Date(Date.now() - 1000 * 60 * 60 * 72),
      },
    ])
    .returning();

  await db.insert(payments).values([
    {
      orderId: insertedOrders[0].id,
      method: "Cash",
      status: "Pending",
      amount: insertedOrders[0].totalPrice,
      transactionId: "cash_pickup_seed742a",
    },
    {
      orderId: insertedOrders[1].id,
      method: "Card",
      status: "Paid",
      amount: insertedOrders[1].totalPrice,
      transactionId: "pi_stripe_test_seed918k",
    },
    {
      orderId: insertedOrders[2].id,
      method: "Cash",
      status: "Paid",
      amount: insertedOrders[2].totalPrice,
      transactionId: "cash_pickup_seed510m",
    },
    {
      orderId: insertedOrders[3].id,
      method: "Card",
      status: "Paid",
      amount: insertedOrders[3].totalPrice,
      transactionId: "pi_stripe_test_seed305f",
    },
  ]);

  // 5. Seed Authentic Ratings
  await db.insert(ratings).values([
    {
      userId: ana.id,
      businessId: zito.id,
      orderId: null,
      stars: 5,
      comment:
        "The sourdough crust was still crackly at 7:30 PM! Incredible value and friendly staff.",
    },
    {
      userId: marko.id,
      businessId: zito.id,
      orderId: insertedOrders[2].id,
      stars: 5,
      comment:
        "Generous bag of warm burek and fresh rolls. Love saving great bakery food from going to waste.",
    },
    {
      userId: ana.id,
      businessId: kroasan.id,
      orderId: insertedOrders[1].id,
      stars: 5,
      comment:
        "Got 2 almond croissants, a pain au chocolat, and a cardamom bun for under €5. Pure joy!",
    },
    {
      userId: marko.id,
      businessId: slatka.id,
      orderId: insertedOrders[3].id,
      stars: 4,
      comment:
        "Delicious fruit danishes and super fast pickup by the Ohrid promenade.",
    },
    {
      userId: ana.id,
      businessId: zlatno.id,
      orderId: null,
      stars: 5,
      comment:
        "Best sesame simit and traditional country loaves in Bitola. Always freshly bagged.",
    },
    {
      userId: marko.id,
      businessId: linen.id,
      orderId: null,
      stars: 5,
      comment:
        "Rosemary focaccia was phenomenal even the next morning after toasting.",
    },
  ]);
}
