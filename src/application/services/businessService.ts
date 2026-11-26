import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { businesses, packages, ratings, users } from "@/db/schema";
import { ensureSeedData } from "@/db/seed";
import type {
  BusinessStatus,
  BusinessSummaryDTO,
  PackageCategory,
  PackageDTO,
  PackageStatus,
  RatingDTO,
} from "@/domain/entities";
import {
  DomainError,
  calculateDiscountPercent,
  registerBusinessSchema,
} from "@/domain/rules";

export async function registerBusiness(
  ownerUserId: number,
  rawInput: unknown
): Promise<BusinessSummaryDTO> {
  await ensureSeedData();
  const parsed = registerBusinessSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new DomainError(parsed.error.issues[0]?.message ?? "Invalid business data", 400);
  }

  const [owner] = await db
    .select()
    .from(users)
    .where(eq(users.id, ownerUserId))
    .limit(1);

  if (!owner) {
    throw new DomainError("User not found", 404);
  }

  if (owner.role !== "Business") {
    throw new DomainError(
      "Only accounts with the Business role can register a bakery",
      403
    );
  }

  const existing = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(eq(businesses.ownerUserId, ownerUserId))
    .limit(1);

  if (existing.length > 0) {
    throw new DomainError("You already have a registered bakery", 409);
  }

  const data = parsed.data;
  const [created] = await db
    .insert(businesses)
    .values({
      ownerUserId,
      name: data.name,
      city: data.city,
      address: data.address,
      contact: data.contact,
      workingHours: data.workingHours,
      commissionRate: data.commissionRate,
      status: "Active",
      description: data.description ?? null,
      imageUrl: data.imageUrl || "/images/pkg-bread.jpg",
    })
    .returning();

  return {
    id: created.id,
    ownerUserId: created.ownerUserId,
    name: created.name,
    city: created.city,
    address: created.address,
    contact: created.contact,
    workingHours: created.workingHours,
    commissionRate: created.commissionRate,
    status: created.status as BusinessStatus,
    description: created.description,
    imageUrl: created.imageUrl,
    averageRating: 0,
    ratingsCount: 0,
    activePackagesCount: 0,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function listBusinesses(filters?: {
  city?: string;
}): Promise<BusinessSummaryDTO[]> {
  await ensureSeedData();

  const allBusinesses = await db
    .select()
    .from(businesses)
    .orderBy(desc(businesses.createdAt));

  const allRatings = await db.select().from(ratings);
  const allPackages = await db.select().from(packages);

  const cityFilter = filters?.city?.trim().toLowerCase();

  return allBusinesses
    .filter((b) => {
      if (cityFilter && cityFilter !== "all") {
        return b.city.toLowerCase() === cityFilter;
      }
      return true;
    })
    .map((b) => {
      const bRatings = allRatings.filter((r) => r.businessId === b.id);
      const avgRating =
        bRatings.length > 0
          ? Number(
              (
                bRatings.reduce((sum, r) => sum + r.stars, 0) / bRatings.length
              ).toFixed(1)
            )
          : 0;

      const activePkgs = allPackages.filter(
        (p) =>
          p.businessId === b.id && p.status === "Available" && p.quantity > 0
      ).length;

      return {
        id: b.id,
        ownerUserId: b.ownerUserId,
        name: b.name,
        city: b.city,
        address: b.address,
        contact: b.contact,
        workingHours: b.workingHours,
        commissionRate: b.commissionRate,
        status: b.status as BusinessStatus,
        description: b.description,
        imageUrl: b.imageUrl,
        averageRating: avgRating,
        ratingsCount: bRatings.length,
        activePackagesCount: activePkgs,
        createdAt: b.createdAt.toISOString(),
      };
    });
}

export async function getBusinessDetail(businessId: number): Promise<{
  business: BusinessSummaryDTO;
  packages: PackageDTO[];
  ratings: RatingDTO[];
}> {
  await ensureSeedData();

  const [b] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);

  if (!b) {
    throw new DomainError("Bakery not found", 404);
  }

  const bRatingsRows = await db
    .select({
      id: ratings.id,
      userId: ratings.userId,
      userName: users.name,
      businessId: ratings.businessId,
      orderId: ratings.orderId,
      stars: ratings.stars,
      comment: ratings.comment,
      createdAt: ratings.createdAt,
    })
    .from(ratings)
    .innerJoin(users, eq(ratings.userId, users.id))
    .where(eq(ratings.businessId, b.id))
    .orderBy(desc(ratings.createdAt));

  const avgRating =
    bRatingsRows.length > 0
      ? Number(
          (
            bRatingsRows.reduce((sum, r) => sum + r.stars, 0) /
            bRatingsRows.length
          ).toFixed(1)
        )
      : 0;

  const bPackagesRows = await db
    .select()
    .from(packages)
    .where(eq(packages.businessId, b.id))
    .orderBy(desc(packages.createdAt));

  const activePkgsCount = bPackagesRows.filter(
    (p) => p.status === "Available" && p.quantity > 0
  ).length;

  const businessSummary: BusinessSummaryDTO = {
    id: b.id,
    ownerUserId: b.ownerUserId,
    name: b.name,
    city: b.city,
    address: b.address,
    contact: b.contact,
    workingHours: b.workingHours,
    commissionRate: b.commissionRate,
    status: b.status as BusinessStatus,
    description: b.description,
    imageUrl: b.imageUrl,
    averageRating: avgRating,
    ratingsCount: bRatingsRows.length,
    activePackagesCount: activePkgsCount,
    createdAt: b.createdAt.toISOString(),
  };

  const formattedPackages: PackageDTO[] = bPackagesRows.map((p) => ({
    id: p.id,
    businessId: b.id,
    businessName: b.name,
    businessCity: b.city,
    businessAddress: b.address,
    businessRating: avgRating,
    title: p.title,
    description: p.description,
    category: p.category as PackageCategory,
    price: p.price,
    discountPrice: p.discountPrice,
    discountPercent: calculateDiscountPercent(p.price, p.discountPrice),
    pickupStart: p.pickupStart,
    pickupEnd: p.pickupEnd,
    pickupTime: p.pickupTime,
    quantity: p.quantity,
    initialQuantity: p.initialQuantity,
    status: p.status as PackageStatus,
    imageUrl: p.imageUrl,
    createdAt: p.createdAt.toISOString(),
  }));

  const formattedRatings: RatingDTO[] = bRatingsRows.map((r) => ({
    id: r.id,
    userId: r.userId,
    userName: r.userName,
    businessId: r.businessId,
    orderId: r.orderId,
    stars: r.stars,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
  }));

  return {
    business: businessSummary,
    packages: formattedPackages,
    ratings: formattedRatings,
  };
}
