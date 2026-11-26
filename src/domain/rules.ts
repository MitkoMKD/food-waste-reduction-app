import { z } from "zod";
import {
  PACKAGE_CATEGORIES,
  PACKAGE_STATUSES,
  PAYMENT_METHODS,
  USER_ROLES,
} from "./entities";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(hhmm: string): number {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

export function validatePickupWindow(start: string, end: string): boolean {
  if (!timeRegex.test(start) || !timeRegex.test(end)) return false;
  return parseTimeToMinutes(start) < parseTimeToMinutes(end);
}

export function formatPickupTimeLabel(start: string, end: string): string {
  return `Today ${start} – ${end}`;
}

export function calculateDiscountPercent(
  price: number,
  discountPrice: number
): number {
  if (price <= 0 || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}

export function calculateCo2SavedKg(bagsCount: number): number {
  return Number((bagsCount * 2.5).toFixed(1));
}

export function generatePickupCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CRUMB-${code}`;
}

export const registerUserSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  role: z.enum(USER_ROLES).default("Customer"),
  phone: z.string().trim().max(40).optional().nullable(),
  city: z.string().trim().max(60).optional().nullable(),
});

export const loginUserSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const registerBusinessSchema = z.object({
  name: z.string().trim().min(2, "Bakery name is required").max(120),
  city: z.string().trim().min(2, "City is required").max(60),
  address: z.string().trim().min(4, "Street address is required").max(200),
  contact: z.string().trim().min(5, "Contact phone or email is required").max(100),
  workingHours: z.string().trim().min(3, "Working hours are required").max(100),
  commissionRate: z.coerce.number().min(0).max(50).default(15),
  description: z.string().trim().max(500).optional().nullable(),
  imageUrl: z.string().trim().max(300).optional().nullable(),
});

export const createPackageSchema = z
  .object({
    title: z.string().trim().min(3, "Package title must be at least 3 characters").max(140),
    description: z.string().trim().max(500).optional().nullable(),
    category: z.enum(PACKAGE_CATEGORIES),
    price: z.coerce.number().positive("Original price must be greater than 0"),
    discountPrice: z.coerce.number().positive("Discount price must be greater than 0"),
    pickupStart: z.string().regex(timeRegex, "Pickup start must be HH:MM (e.g. 19:00)"),
    pickupEnd: z.string().regex(timeRegex, "Pickup end must be HH:MM (e.g. 21:00)"),
    quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(100),
    imageUrl: z.string().trim().max(300).optional().nullable(),
  })
  .refine((data) => data.discountPrice < data.price, {
    message: "Discount price must be lower than original price to reduce waste",
    path: ["discountPrice"],
  })
  .refine((data) => validatePickupWindow(data.pickupStart, data.pickupEnd), {
    message: "Pickup end time must be after pickup start time",
    path: ["pickupEnd"],
  });

export const updatePackageSchema = z
  .object({
    title: z.string().trim().min(3).max(140).optional(),
    description: z.string().trim().max(500).optional().nullable(),
    category: z.enum(PACKAGE_CATEGORIES).optional(),
    price: z.coerce.number().positive().optional(),
    discountPrice: z.coerce.number().positive().optional(),
    pickupStart: z.string().regex(timeRegex).optional(),
    pickupEnd: z.string().regex(timeRegex).optional(),
    quantity: z.coerce.number().int().min(0).max(100).optional(),
    status: z.enum(PACKAGE_STATUSES).optional(),
    imageUrl: z.string().trim().max(300).optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.price !== undefined && data.discountPrice !== undefined) {
        return data.discountPrice < data.price;
      }
      return true;
    },
    {
      message: "Discount price must be lower than original price",
      path: ["discountPrice"],
    }
  )
  .refine(
    (data) => {
      if (data.pickupStart && data.pickupEnd) {
        return validatePickupWindow(data.pickupStart, data.pickupEnd);
      }
      return true;
    },
    {
      message: "Pickup end time must be after pickup start time",
      path: ["pickupEnd"],
    }
  );

export const createOrderSchema = z.object({
  packageId: z.coerce.number().int().positive("Valid packageId is required"),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
  paymentMethod: z.enum(PAYMENT_METHODS).default("Cash"),
  cardLast4: z.string().trim().max(4).optional(),
});

export const confirmPickupSchema = z.object({
  pickupCode: z.string().trim().max(30).optional(),
});

export const createRatingSchema = z.object({
  businessId: z.coerce.number().int().positive(),
  orderId: z.coerce.number().int().positive().optional().nullable(),
  stars: z.coerce.number().int().min(1, "Minimum rating is 1 star").max(5, "Maximum rating is 5 stars"),
  comment: z.string().trim().max(500).optional().nullable(),
});

export class DomainError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "DomainError";
    this.statusCode = statusCode;
  }
}
