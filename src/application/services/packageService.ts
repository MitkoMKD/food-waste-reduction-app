import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { businesses, packages, ratings } from "@/db/schema";
import { ensureSeedData } from "@/db/seed";
import type {
  PackageCategory,
  PackageDTO,
  PackageStatus,
} from "@/domain/entities";
import {
  DomainError,
  calculateDiscountPercent,
  createPackageSchema,
  formatPickupTimeLabel,
  parseTimeToMinutes,
  updatePackageSchema,
  validatePickupWindow,
} from "@/domain/rules";

const DEFAULT_CATEGORY_IMAGES: Record<PackageCategory, string> = {
  Bread: "/images/pkg-bread.jpg",
  Pastry: "/images/pkg-pastry.jpg",
  Sweets: "/images/pkg-sweets.jpg",
};

export async function createPackage(
  ownerUserId: number,
  rawInput: unknown
): Promise<PackageDTO> {
  await ensureSeedData();
  const parsed = createPackageSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new DomainError(parsed.error.issues[0]?.message ?? "Invalid package data", 400);
  }

  const [business] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.ownerUserId, ownerUserId))
    .limit(1);

  if (!business) {
    throw new DomainError(
      "You must register your bakery before creating surplus packages",
      403
    );
  }

  const data = parsed.data;
  const pickupTime = formatPickupTimeLabel(data.pickupStart, data.pickupEnd);
  const imageUrl =
    data.imageUrl && data.imageUrl.trim().length > 0
      ? data.imageUrl.trim()
      : DEFAULT_CATEGORY_IMAGES[data.category];

  const [created] = await db
    .insert(packages)
    .values({
      businessId: business.id,
      title: data.title,
      description: data.description ?? null,
      category: data.category,
      price: Number(data.price.toFixed(2)),
      discountPrice: Number(data.discountPrice.toFixed(2)),
      pickupStart: data.pickupStart,
      pickupEnd: data.pickupEnd,
      pickupTime,
      quantity: data.quantity,
      initialQuantity: data.quantity,
      status: "Available",
      imageUrl,
    })
    .returning();

  return {
    id: created.id,
    businessId: business.id,
    businessName: business.name,
    businessCity: business.city,
    businessAddress: business.address,
    businessRating: 0,
    title: created.title,
    description: created.description,
    category: created.category as PackageCategory,
    price: created.price,
    discountPrice: created.discountPrice,
    discountPercent: calculateDiscountPercent(
      created.price,
      created.discountPrice
    ),
    pickupStart: created.pickupStart,
    pickupEnd: created.pickupEnd,
    pickupTime: created.pickupTime,
    quantity: created.quantity,
    initialQuantity: created.initialQuantity,
    status: created.status as PackageStatus,
    imageUrl: created.imageUrl,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function listPackages(filters?: {
  city?: string;
  category?: string;
  time?: string;
  search?: string;
  businessId?: number;
  includeAll?: boolean;
}): Promise<PackageDTO[]> {
  await ensureSeedData();

  const rows = await db
    .select({
      pkg: packages,
      biz: businesses,
    })
    .from(packages)
    .innerJoin(businesses, eq(packages.businessId, businesses.id))
    .orderBy(desc(packages.createdAt));

  const allRatings = await db.select().from(ratings);
  const ratingMap = new Map<number, number>();

  const groupedRatings = new Map<number, number[]>();
  for (const r of allRatings) {
    const arr = groupedRatings.get(r.businessId) ?? [];
    arr.push(r.stars);
    groupedRatings.set(r.businessId, arr);
  }
  for (const [bId, starsArr] of groupedRatings.entries()) {
    ratingMap.set(
      bId,
      Number((starsArr.reduce((a, b) => a + b, 0) / starsArr.length).toFixed(1))
    );
  }

  const cityFilter = filters?.city?.trim().toLowerCase();
  const categoryFilter = filters?.category?.trim().toLowerCase();
  const timeFilter = filters?.time?.trim().toLowerCase();
  const searchFilter = filters?.search?.trim().toLowerCase();

  return rows
    .filter(({ pkg, biz }) => {
      if (!filters?.includeAll) {
        if (pkg.status !== "Available" || pkg.quantity <= 0) return false;
      }
      if (filters?.businessId && pkg.businessId !== filters.businessId) {
        return false;
      }
      if (cityFilter && cityFilter !== "all") {
        if (biz.city.toLowerCase() !== cityFilter) return false;
      }
      if (categoryFilter && categoryFilter !== "all") {
        if (pkg.category.toLowerCase() !== categoryFilter) return false;
      }
      if (timeFilter && timeFilter !== "all") {
        const startMins = parseTimeToMinutes(pkg.pickupStart);
        const endMins = parseTimeToMinutes(pkg.pickupEnd);
        if (timeFilter === "early" || timeFilter === "afternoon") {
          // Pickup starts before 18:30
          if (startMins >= 18 * 60 + 30) return false;
        } else if (timeFilter === "evening") {
          // Overlaps 18:00–20:00
          if (!(startMins < 20 * 60 && endMins > 18 * 60)) return false;
        } else if (timeFilter === "late") {
          // Ends after 20:00
          if (endMins <= 20 * 60) return false;
        } else if (/^\d{2}:\d{2}$/.test(timeFilter)) {
          const targetMins = parseTimeToMinutes(timeFilter);
          if (!(targetMins >= startMins && targetMins <= endMins)) return false;
        }
      }
      if (searchFilter) {
        const haystack =
          `${pkg.title} ${pkg.description ?? ""} ${biz.name} ${biz.city} ${pkg.category}`.toLowerCase();
        if (!haystack.includes(searchFilter)) return false;
      }
      return true;
    })
    .map(({ pkg, biz }) => ({
      id: pkg.id,
      businessId: biz.id,
      businessName: biz.name,
      businessCity: biz.city,
      businessAddress: biz.address,
      businessRating: ratingMap.get(biz.id) ?? 0,
      title: pkg.title,
      description: pkg.description,
      category: pkg.category as PackageCategory,
      price: pkg.price,
      discountPrice: pkg.discountPrice,
      discountPercent: calculateDiscountPercent(pkg.price, pkg.discountPrice),
      pickupStart: pkg.pickupStart,
      pickupEnd: pkg.pickupEnd,
      pickupTime: pkg.pickupTime,
      quantity: pkg.quantity,
      initialQuantity: pkg.initialQuantity,
      status: pkg.status as PackageStatus,
      imageUrl: pkg.imageUrl,
      createdAt: pkg.createdAt.toISOString(),
    }));
}

export async function updatePackage(
  ownerUserId: number,
  packageId: number,
  rawInput: unknown
): Promise<PackageDTO> {
  await ensureSeedData();
  const parsed = updatePackageSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new DomainError(parsed.error.issues[0]?.message ?? "Invalid update data", 400);
  }

  const [existing] = await db
    .select({
      pkg: packages,
      biz: businesses,
    })
    .from(packages)
    .innerJoin(businesses, eq(packages.businessId, businesses.id))
    .where(eq(packages.id, packageId))
    .limit(1);

  if (!existing) {
    throw new DomainError("Package not found", 404);
  }

  if (existing.biz.ownerUserId !== ownerUserId) {
    throw new DomainError("You can only edit packages for your own bakery", 403);
  }

  const data = parsed.data;
  const nextPrice = data.price ?? existing.pkg.price;
  const nextDiscount = data.discountPrice ?? existing.pkg.discountPrice;
  if (nextDiscount >= nextPrice) {
    throw new DomainError("Discount price must be lower than original price", 400);
  }

  const nextStart = data.pickupStart ?? existing.pkg.pickupStart;
  const nextEnd = data.pickupEnd ?? existing.pkg.pickupEnd;
  if (!validatePickupWindow(nextStart, nextEnd)) {
    throw new DomainError("Pickup end time must be after pickup start time", 400);
  }

  const nextQuantity = data.quantity ?? existing.pkg.quantity;
  let nextStatus = data.status ?? (existing.pkg.status as PackageStatus);
  if (nextQuantity === 0 && nextStatus === "Available") {
    nextStatus = "Sold";
  } else if (nextQuantity > 0 && nextStatus === "Sold" && data.status === undefined) {
    nextStatus = "Available";
  }

  const [updated] = await db
    .update(packages)
    .set({
      title: data.title ?? existing.pkg.title,
      description:
        data.description !== undefined
          ? data.description
          : existing.pkg.description,
      category: data.category ?? existing.pkg.category,
      price: Number(nextPrice.toFixed(2)),
      discountPrice: Number(nextDiscount.toFixed(2)),
      pickupStart: nextStart,
      pickupEnd: nextEnd,
      pickupTime: formatPickupTimeLabel(nextStart, nextEnd),
      quantity: nextQuantity,
      initialQuantity: Math.max(existing.pkg.initialQuantity, nextQuantity),
      status: nextStatus,
      imageUrl: data.imageUrl || existing.pkg.imageUrl,
    })
    .where(eq(packages.id, packageId))
    .returning();

  return {
    id: updated.id,
    businessId: existing.biz.id,
    businessName: existing.biz.name,
    businessCity: existing.biz.city,
    businessAddress: existing.biz.address,
    businessRating: 0,
    title: updated.title,
    description: updated.description,
    category: updated.category as PackageCategory,
    price: updated.price,
    discountPrice: updated.discountPrice,
    discountPercent: calculateDiscountPercent(
      updated.price,
      updated.discountPrice
    ),
    pickupStart: updated.pickupStart,
    pickupEnd: updated.pickupEnd,
    pickupTime: updated.pickupTime,
    quantity: updated.quantity,
    initialQuantity: updated.initialQuantity,
    status: updated.status as PackageStatus,
    imageUrl: updated.imageUrl,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function deletePackage(
  ownerUserId: number,
  packageId: number
): Promise<{ deletedId: number }> {
  await ensureSeedData();
  const [existing] = await db
    .select({
      pkg: packages,
      biz: businesses,
    })
    .from(packages)
    .innerJoin(businesses, eq(packages.businessId, businesses.id))
    .where(eq(packages.id, packageId))
    .limit(1);

  if (!existing) {
    throw new DomainError("Package not found", 404);
  }

  if (existing.biz.ownerUserId !== ownerUserId) {
    throw new DomainError("You can only delete packages for your own bakery", 403);
  }

  await db.delete(packages).where(eq(packages.id, packageId));
  return { deletedId: packageId };
}
