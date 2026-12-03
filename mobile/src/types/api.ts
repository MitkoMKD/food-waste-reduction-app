export type UserRole = "Customer" | "Business";
export type PackageCategory = "Bread" | "Pastry" | "Sweets";
export type PaymentMethod = "Cash" | "Card";
export type PickupStatus = "Reserved" | "PickedUp" | "Cancelled";

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  city: string | null;
  createdAt: string;
}

export interface PackageItem {
  id: number;
  businessId: number;
  businessName: string;
  businessCity: string;
  businessAddress: string;
  businessRating: number;
  title: string;
  description: string | null;
  category: PackageCategory;
  price: number;
  discountPrice: number;
  discountPercent: number;
  pickupStart: string;
  pickupEnd: string;
  pickupTime: string;
  quantity: number;
  initialQuantity: number;
  status: "Available" | "Sold" | "Expired";
  imageUrl: string;
  createdAt: string;
}

export interface OrderItem {
  id: number;
  userId: number;
  packageId: number;
  packageTitle: string;
  packageCategory: PackageCategory;
  packageImageUrl: string;
  businessId: number;
  businessName: string;
  businessCity: string;
  businessAddress: string;
  pickupTime: string;
  quantity: number;
  totalPrice: number;
  originalTotalPrice: number;
  pickupCode: string;
  pickupStatus: PickupStatus;
  createdAt: string;
  pickedUpAt: string | null;
  payment: {
    id: number;
    method: PaymentMethod;
    status: "Pending" | "Paid" | "Refunded";
    amount: number;
    transactionId: string;
  } | null;
}

export interface UserImpact {
  bagsRescued: number;
  moneySaved: number;
  co2SavedKg: number;
}