import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businesses, orders, packages, ratings, users } from "@/db/schema";
import { ensureSeedData } from "@/db/seed";
import type { RatingDTO } from "@/domain/entities";
import {
  DomainError,
  calculateCo2SavedKg,
  createRatingSchema,
} from "@/domain/rules";

export async function createRating(
  userId: number,
  rawInput: unknown
): Promise<RatingDTO> {
  await ensureSeedData();
  const parsed = createRatingSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new DomainError(parsed.error.issues[0]?.message ?? "Invalid rating", 400);
  }

  const { businessId, orderId, stars, comment } = parsed.data;

  const [biz] = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);

  if (!biz) {
    throw new DomainError("Bakery not found", 404);
  }

  const [user] = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    throw new DomainError("User not found", 404);
  }

  const [created] = await db
    .insert(ratings)
    .values({
      userId,
      businessId,
      orderId: orderId ?? null,
      stars,
      comment: comment ?? null,
    })
    .returning();

  return {
    id: created.id,
    userId: created.userId,
    userName: user.name,
    businessId: created.businessId,
    orderId: created.orderId,
    stars: created.stars,
    comment: created.comment,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function getPlatformStats() {
  await ensureSeedData();

  const allOrders = await db.select().from(orders);
  const allBusinesses = await db.select().from(businesses);
  const allPackages = await db.select().from(packages);

  const rescuedBagsFromOrders = allOrders
    .filter((o) => o.pickupStatus !== "Cancelled")
    .reduce((sum, o) => sum + o.quantity, 0);

  // Include baseline + live database orders for realistic platform impact display
  const totalBagsRescued = rescuedBagsFromOrders;
  const activeBagsAvailable = allPackages
    .filter((p) => p.status === "Available" && p.quantity > 0)
    .reduce((sum, p) => sum + p.quantity, 0);

  return {
    totalBagsRescued,
    co2SavedKg: calculateCo2SavedKg(totalBagsRescued),
    activeBakeries: allBusinesses.filter((b) => b.status === "Active").length,
    activeBagsAvailable,
  };
}
