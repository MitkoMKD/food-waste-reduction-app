import {
  pgTable,
  serial,
  text,
  integer,
  doublePrecision,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("Customer"), // 'Customer' | 'Business'
  passwordHash: text("password_hash").notNull(),
  phone: text("phone"),
  city: text("city"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const businesses = pgTable("businesses", {
  id: serial("id").primaryKey(),
  ownerUserId: integer("owner_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  city: text("city").notNull(),
  address: text("address").notNull(),
  contact: text("contact").notNull(),
  workingHours: text("working_hours").notNull(),
  commissionRate: doublePrecision("commission_rate").notNull().default(15),
  status: text("status").notNull().default("Active"), // 'Active' | 'Pending' | 'Suspended'
  description: text("description"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const packages = pgTable("packages", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull(), // 'Bread' | 'Pastry' | 'Sweets'
  price: doublePrecision("price").notNull(),
  discountPrice: doublePrecision("discount_price").notNull(),
  pickupStart: text("pickup_start").notNull(), // e.g., '19:00'
  pickupEnd: text("pickup_end").notNull(), // e.g., '21:00'
  pickupTime: text("pickup_time").notNull(), // e.g., 'Today 19:00 – 21:00'
  quantity: integer("quantity").notNull(),
  initialQuantity: integer("initial_quantity").notNull(),
  status: text("status").notNull().default("Available"), // 'Available' | 'Sold' | 'Expired'
  imageUrl: text("image_url").notNull().default("/images/pkg-bread.jpg"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  packageId: integer("package_id")
    .notNull()
    .references(() => packages.id, { onDelete: "cascade" }),
  businessId: integer("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  quantity: integer("quantity").notNull().default(1),
  totalPrice: doublePrecision("total_price").notNull(),
  pickupCode: text("pickup_code").notNull(),
  pickupStatus: text("pickup_status").notNull().default("Reserved"), // 'Reserved' | 'PickedUp' | 'Cancelled'
  createdAt: timestamp("created_at").defaultNow().notNull(),
  pickedUpAt: timestamp("picked_up_at"),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .unique()
    .references(() => orders.id, { onDelete: "cascade" }),
  method: text("method").notNull().default("Cash"), // 'Cash' | 'Card'
  status: text("status").notNull().default("Pending"), // 'Pending' | 'Paid' | 'Refunded'
  amount: doublePrecision("amount").notNull(),
  transactionId: text("transaction_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const ratings = pgTable("ratings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  businessId: integer("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  orderId: integer("order_id").references(() => orders.id, {
    onDelete: "set null",
  }),
  stars: integer("stars").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type UserRow = typeof users.$inferSelect;
export type BusinessRow = typeof businesses.$inferSelect;
export type PackageRow = typeof packages.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;
export type RatingRow = typeof ratings.$inferSelect;
