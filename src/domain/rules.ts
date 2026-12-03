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
  email: z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email address")),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  role: z.enum(USER_ROLES).default("Customer"),
  phone: z.string().trim().max(40).optional().nullable(),
  city: z.string().trim().max(60).optional().nullable(),
}).strict();

export const loginUserSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email address")),
  password: z.string().min(1, "Password is required").max(100),
}).strict();

export const registerBusinessSchema = z.object({
  name: z.string().trim().min(2, "Bakery name is required").max(120),
  city: z.string().trim().min(2, "City is required").max(60),
  address: z.string().trim().min(4, "Street address is required").max(200),
  contact: z.string().trim().min(5, "Contact phone or email is required").max(100),
  workingHours: z.string().trim().min(3, "Working hours are required").max(100),
  commissionRate: z.number().min(0).max(50).default(15),
  description: z.string().trim().max(500).optional().nullable(),
  imageUrl: z.string().trim().max(300).optional().nullable(),
}).strict();

export const createPackageSchema = z
  .object({
    title: z.string().trim().min(3, "Package title must be at least 3 characters").max(140),
    description: z.string().trim().max(500).optional().nullable(),
    category: z.enum(PACKAGE_CATEGORIES),
    price: z.number().finite().gt(0, "Original price must be greater than 0").max(100000, "Original price is too large"),
    discountPrice: z.number().finite().gt(0, "Discount price must be greater than 0").max(100000, "Discount price is too large"),
    pickupStart: z.string().regex(timeRegex, "Pickup start must be HH:MM (e.g. 19:00)"),
    pickupEnd: z.string().regex(timeRegex, "Pickup end must be HH:MM (e.g. 21:00)"),
    quantity: z.number().int().min(1, "Quantity must be at least 1").max(100),
    imageUrl: z.string().trim().max(300).optional().nullable(),
  })
  .refine((data) => data.discountPrice < data.price, {
    message: "Discount price must be lower than original price to reduce waste",
    path: ["discountPrice"],
  })
  .refine((data) => validatePickupWindow(data.pickupStart, data.pickupEnd), {
    message: "Pickup end time must be after pickup start time",
    path: ["pickupEnd"],
  })
  .strict();

export const updatePackageSchema = z
  .object({
    title: z.string().trim().min(3).max(140).optional(),
    description: z.string().trim().max(500).optional().nullable(),
    category: z.enum(PACKAGE_CATEGORIES).optional(),
    price: z.number().finite().gt(0).max(100000).optional(),
    discountPrice: z.number().finite().gt(0).max(100000).optional(),
    pickupStart: z.string().regex(timeRegex).optional(),
    pickupEnd: z.string().regex(timeRegex).optional(),
    quantity: z.number().int().min(0).max(100).optional(),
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
  )
  .strict();

export const createOrderSchema = z.object({
  packageId: z.number().int().gt(0, "Valid packageId is required"),
  quantity: z.number().int().min(1).max(10).default(1),
  paymentMethod: z.enum(PAYMENT_METHODS).default("Cash"),
  cardLast4: z.string().trim().regex(/^\d{4}$/, "Card last 4 digits must contain exactly 4 numbers").optional(),
}).strict();

export const confirmPickupSchema = z.object({
  pickupCode: z.string().trim().min(1, "Pickup code is required").max(30),
}).strict();

export const createRatingSchema = z.object({
  businessId: z.number().int().gt(0),
  orderId: z.number().int().gt(0).optional().nullable(),
  stars: z.number().int().min(1, "Minimum rating is 1 star").max(5, "Maximum rating is 5 stars"),
  comment: z.string().trim().max(500).optional().nullable(),
}).strict();

export class DomainError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "DomainError";
    this.statusCode = statusCode;
  }
}
