import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { businesses, orders, packages, payments, users } from "@/db/schema";
import { ensureSeedData } from "@/db/seed";
import type {
  OrderDTO,
  PackageCategory,
  PaymentMethod,
  PaymentStatus,
  PickupStatus,
  UserRole,
} from "@/domain/entities";
import {
  DomainError,
  confirmPickupSchema,
  createOrderSchema,
  generatePickupCode,
  validatePickupWindow,
} from "@/domain/rules";
import { processPayment } from "@/infrastructure/payments/paymentGateway";

export async function createOrder(
  userId: number,
  rawInput: unknown
): Promise<OrderDTO> {
  await ensureSeedData();
  const parsed = createOrderSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new DomainError(parsed.error.issues[0]?.message ?? "Invalid order request", 400);
  }

  const { packageId, quantity, paymentMethod } = parsed.data;

  const result = await db.transaction(async (tx) => {
    const [pkgRow] = await tx
      .select({
        pkg: packages,
        biz: businesses,
      })
      .from(packages)
      .innerJoin(businesses, eq(packages.businessId, businesses.id))
      .where(eq(packages.id, packageId))
      .limit(1);

    if (!pkgRow) {
      throw new DomainError("Surplus package not found", 404);
    }

    const { pkg, biz } = pkgRow;

    if (pkg.status !== "Available" || pkg.quantity <= 0) {
      throw new DomainError("This surplus package is already sold out", 409);
    }

    if (pkg.quantity < quantity) {
      throw new DomainError(
        `Only ${pkg.quantity} bag(s) remaining for this package`,
        409
      );
    }

    if (!validatePickupWindow(pkg.pickupStart, pkg.pickupEnd)) {
      throw new DomainError("Package pickup window is invalid", 400);
    }

    const remainingQuantity = pkg.quantity - quantity;
    const nextStatus = remainingQuantity === 0 ? "Sold" : "Available";

    await tx
      .update(packages)
      .set({
        quantity: remainingQuantity,
        status: nextStatus,
      })
      .where(eq(packages.id, pkg.id));

    const totalPrice = Number((pkg.discountPrice * quantity).toFixed(2));
    const pickupCode = generatePickupCode();

    const [createdOrder] = await tx
      .insert(orders)
      .values({
        userId,
        packageId: pkg.id,
        businessId: biz.id,
        quantity,
        totalPrice,
        pickupCode,
        pickupStatus: "Reserved",
      })
      .returning();

    const paymentOutcome = await processPayment({
      method: paymentMethod,
      amount: totalPrice,
      currency: "EUR",
      orderDescription: `CrumbSave Order #${createdOrder.id} - ${pkg.title} (${biz.name})`,
    });

    const [createdPayment] = await tx
      .insert(payments)
      .values({
        orderId: createdOrder.id,
        method: paymentOutcome.method,
        status: paymentOutcome.status,
        amount: totalPrice,
        transactionId: paymentOutcome.transactionId,
      })
      .returning();

    return {
      order: createdOrder,
      payment: createdPayment,
      pkg,
      biz,
    };
  });

  return {
    id: result.order.id,
    userId: result.order.userId,
    packageId: result.pkg.id,
    packageTitle: result.pkg.title,
    packageCategory: result.pkg.category as PackageCategory,
    packageImageUrl: result.pkg.imageUrl,
    businessId: result.biz.id,
    businessName: result.biz.name,
    businessCity: result.biz.city,
    businessAddress: result.biz.address,
    pickupTime: result.pkg.pickupTime,
    quantity: result.order.quantity,
    totalPrice: result.order.totalPrice,
    originalTotalPrice: Number(
      (result.pkg.price * result.order.quantity).toFixed(2)
    ),
    pickupCode: result.order.pickupCode,
    pickupStatus: result.order.pickupStatus as PickupStatus,
    createdAt: result.order.createdAt.toISOString(),
    pickedUpAt: result.order.pickedUpAt?.toISOString() ?? null,
    payment: {
      id: result.payment.id,
      method: result.payment.method as PaymentMethod,
      status: result.payment.status as PaymentStatus,
      amount: result.payment.amount,
      transactionId: result.payment.transactionId,
    },
  };
}

export async function getUserOrders(userId: number): Promise<OrderDTO[]> {
  await ensureSeedData();
  const rows = await db
    .select({
      order: orders,
      pkg: packages,
      biz: businesses,
      payment: payments,
    })
    .from(orders)
    .innerJoin(packages, eq(orders.packageId, packages.id))
    .innerJoin(businesses, eq(orders.businessId, businesses.id))
    .leftJoin(payments, eq(payments.orderId, orders.id))
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt));

  return rows.map(({ order, pkg, biz, payment }) => ({
    id: order.id,
    userId: order.userId,
    packageId: pkg.id,
    packageTitle: pkg.title,
    packageCategory: pkg.category as PackageCategory,
    packageImageUrl: pkg.imageUrl,
    businessId: biz.id,
    businessName: biz.name,
    businessCity: biz.city,
    businessAddress: biz.address,
    pickupTime: pkg.pickupTime,
    quantity: order.quantity,
    totalPrice: order.totalPrice,
    originalTotalPrice: Number((pkg.price * order.quantity).toFixed(2)),
    pickupCode: order.pickupCode,
    pickupStatus: order.pickupStatus as PickupStatus,
    createdAt: order.createdAt.toISOString(),
    pickedUpAt: order.pickedUpAt?.toISOString() ?? null,
    payment: payment
      ? {
          id: payment.id,
          method: payment.method as PaymentMethod,
          status: payment.status as PaymentStatus,
          amount: payment.amount,
          transactionId: payment.transactionId,
        }
      : null,
  }));
}

export async function getBusinessOrders(
  ownerUserId: number
): Promise<OrderDTO[]> {
  await ensureSeedData();
  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.ownerUserId, ownerUserId))
    .limit(1);

  if (!biz) {
    return [];
  }

  const rows = await db
    .select({
      order: orders,
      pkg: packages,
      customer: users,
      payment: payments,
    })
    .from(orders)
    .innerJoin(packages, eq(orders.packageId, packages.id))
    .innerJoin(users, eq(orders.userId, users.id))
    .leftJoin(payments, eq(payments.orderId, orders.id))
    .where(eq(orders.businessId, biz.id))
    .orderBy(desc(orders.createdAt));

  return rows.map(({ order, pkg, customer, payment }) => ({
    id: order.id,
    userId: order.userId,
    customerName: customer.name,
    customerEmail: customer.email,
    customerPhone: customer.phone,
    packageId: pkg.id,
    packageTitle: pkg.title,
    packageCategory: pkg.category as PackageCategory,
    packageImageUrl: pkg.imageUrl,
    businessId: biz.id,
    businessName: biz.name,
    businessCity: biz.city,
    businessAddress: biz.address,
    pickupTime: pkg.pickupTime,
    quantity: order.quantity,
    totalPrice: order.totalPrice,
    originalTotalPrice: Number((pkg.price * order.quantity).toFixed(2)),
    pickupCode: order.pickupCode,
    pickupStatus: order.pickupStatus as PickupStatus,
    createdAt: order.createdAt.toISOString(),
    pickedUpAt: order.pickedUpAt?.toISOString() ?? null,
    payment: payment
      ? {
          id: payment.id,
          method: payment.method as PaymentMethod,
          status: payment.status as PaymentStatus,
          amount: payment.amount,
          transactionId: payment.transactionId,
        }
      : null,
  }));
}

export async function confirmOrderPickup(
  actorUserId: number,
  actorRole: UserRole,
  orderId: number,
  rawBody?: unknown
): Promise<OrderDTO> {
  await ensureSeedData();
  const parsed = confirmPickupSchema.safeParse(rawBody ?? {});
  if (!parsed.success) {
    throw new DomainError("Invalid pickup payload", 400);
  }

  const [found] = await db
    .select({
      order: orders,
      pkg: packages,
      biz: businesses,
      payment: payments,
    })
    .from(orders)
    .innerJoin(packages, eq(orders.packageId, packages.id))
    .innerJoin(businesses, eq(orders.businessId, businesses.id))
    .leftJoin(payments, eq(payments.orderId, orders.id))
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!found) {
    throw new DomainError("Order not found", 404);
  }

  const isOrderOwner = found.order.userId === actorUserId;
  const isBakeryOwner =
    actorRole === "Business" && found.biz.ownerUserId === actorUserId;

  if (!isOrderOwner && !isBakeryOwner) {
    throw new DomainError(
      "You are not authorized to confirm pickup for this order",
      403
    );
  }

  if (found.order.pickupStatus === "PickedUp") {
    throw new DomainError("This order has already been picked up", 409);
  }

  if (found.order.pickupStatus === "Cancelled") {
    throw new DomainError("Cancelled orders cannot be picked up", 400);
  }

  if (
    parsed.data.pickupCode &&
    parsed.data.pickupCode.toUpperCase() !== found.order.pickupCode.toUpperCase()
  ) {
    throw new DomainError("Pickup verification code does not match", 400);
  }

  const now = new Date();
  const [updatedOrder] = await db
    .update(orders)
    .set({
      pickupStatus: "PickedUp",
      pickedUpAt: now,
    })
    .where(eq(orders.id, orderId))
    .returning();

  let updatedPayment = found.payment;
  if (found.payment && found.payment.status === "Pending") {
    const [paidRow] = await db
      .update(payments)
      .set({ status: "Paid" })
      .where(eq(payments.id, found.payment.id))
      .returning();
    updatedPayment = paidRow;
  }

  return {
    id: updatedOrder.id,
    userId: updatedOrder.userId,
    packageId: found.pkg.id,
    packageTitle: found.pkg.title,
    packageCategory: found.pkg.category as PackageCategory,
    packageImageUrl: found.pkg.imageUrl,
    businessId: found.biz.id,
    businessName: found.biz.name,
    businessCity: found.biz.city,
    businessAddress: found.biz.address,
    pickupTime: found.pkg.pickupTime,
    quantity: updatedOrder.quantity,
    totalPrice: updatedOrder.totalPrice,
    originalTotalPrice: Number(
      (found.pkg.price * updatedOrder.quantity).toFixed(2)
    ),
    pickupCode: updatedOrder.pickupCode,
    pickupStatus: updatedOrder.pickupStatus as PickupStatus,
    createdAt: updatedOrder.createdAt.toISOString(),
    pickedUpAt: updatedOrder.pickedUpAt?.toISOString() ?? null,
    payment: updatedPayment
      ? {
          id: updatedPayment.id,
          method: updatedPayment.method as PaymentMethod,
          status: updatedPayment.status as PaymentStatus,
          amount: updatedPayment.amount,
          transactionId: updatedPayment.transactionId,
        }
      : null,
  };
}
