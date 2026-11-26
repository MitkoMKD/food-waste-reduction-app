import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, businesses, orders, packages } from "@/db/schema";
import { ensureSeedData } from "@/db/seed";
import type { SafeUserDTO, UserRole } from "@/domain/entities";
import {
  DomainError,
  calculateCo2SavedKg,
  loginUserSchema,
  registerUserSchema,
} from "@/domain/rules";
import {
  hashPassword,
  signJwtToken,
  verifyPassword,
} from "@/infrastructure/auth/jwt";

function toSafeUser(row: typeof users.$inferSelect): SafeUserDTO {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role === "Business" ? "Business" : "Customer",
    phone: row.phone,
    city: row.city,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function registerUser(rawInput: unknown): Promise<{
  user: SafeUserDTO;
  token: string;
}> {
  await ensureSeedData();
  const parsed = registerUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new DomainError(parsed.error.issues[0]?.message ?? "Invalid input", 400);
  }

  const { name, email, password, role, phone, city } = parsed.data;

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing.length > 0) {
    throw new DomainError("An account with this email already exists", 409);
  }

  const passwordHash = await hashPassword(password);

  const [created] = await db
    .insert(users)
    .values({
      name,
      email,
      passwordHash,
      role,
      phone: phone ?? null,
      city: city ?? null,
    })
    .returning();

  const safeUser = toSafeUser(created);
  const token = await signJwtToken({
    userId: safeUser.id,
    email: safeUser.email,
    role: safeUser.role as UserRole,
    name: safeUser.name,
  });

  return { user: safeUser, token };
}

export async function loginUser(rawInput: unknown): Promise<{
  user: SafeUserDTO;
  token: string;
}> {
  await ensureSeedData();
  const parsed = loginUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new DomainError(parsed.error.issues[0]?.message ?? "Invalid credentials", 400);
  }

  const { email, password } = parsed.data;

  const [found] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!found) {
    throw new DomainError("Invalid email or password", 401);
  }

  const valid = await verifyPassword(password, found.passwordHash);
  if (!valid) {
    throw new DomainError("Invalid email or password", 401);
  }

  const safeUser = toSafeUser(found);
  const token = await signJwtToken({
    userId: safeUser.id,
    email: safeUser.email,
    role: safeUser.role as UserRole,
    name: safeUser.name,
  });

  return { user: safeUser, token };
}

export async function getUserProfile(userId: number) {
  await ensureSeedData();
  const [found] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!found) {
    throw new DomainError("User not found", 404);
  }

  const [ownedBusiness] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.ownerUserId, found.id))
    .limit(1);

  const userOrders = await db
    .select({
      quantity: orders.quantity,
      totalPrice: orders.totalPrice,
      pickupStatus: orders.pickupStatus,
      originalPrice: packages.price,
    })
    .from(orders)
    .innerJoin(packages, eq(orders.packageId, packages.id))
    .where(eq(orders.userId, found.id));

  let bagsRescued = 0;
  let moneySaved = 0;
  for (const o of userOrders) {
    if (o.pickupStatus !== "Cancelled") {
      bagsRescued += o.quantity;
      const originalTotal = o.originalPrice * o.quantity;
      moneySaved += Math.max(0, originalTotal - o.totalPrice);
    }
  }

  return {
    user: toSafeUser(found),
    business: ownedBusiness
      ? {
          id: ownedBusiness.id,
          name: ownedBusiness.name,
          city: ownedBusiness.city,
          address: ownedBusiness.address,
          contact: ownedBusiness.contact,
          workingHours: ownedBusiness.workingHours,
          commissionRate: ownedBusiness.commissionRate,
          status: ownedBusiness.status,
          description: ownedBusiness.description,
          imageUrl: ownedBusiness.imageUrl,
        }
      : null,
    impact: {
      bagsRescued,
      moneySaved: Number(moneySaved.toFixed(2)),
      co2SavedKg: calculateCo2SavedKg(bagsRescued),
    },
  };
}
