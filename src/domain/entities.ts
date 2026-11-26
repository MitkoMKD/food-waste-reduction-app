export const USER_ROLES = ["Customer", "Business"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const BUSINESS_STATUSES = ["Active", "Pending", "Suspended"] as const;
export type BusinessStatus = (typeof BUSINESS_STATUSES)[number];

export const PACKAGE_CATEGORIES = ["Bread", "Pastry", "Sweets"] as const;
export type PackageCategory = (typeof PACKAGE_CATEGORIES)[number];

export const PACKAGE_STATUSES = ["Available", "Sold", "Expired"] as const;
export type PackageStatus = (typeof PACKAGE_STATUSES)[number];

export const PICKUP_STATUSES = ["Reserved", "PickedUp", "Cancelled"] as const;
export type PickupStatus = (typeof PICKUP_STATUSES)[number];

export const PAYMENT_METHODS = ["Cash", "Card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ["Pending", "Paid", "Refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const SUPPORTED_CITIES = [
  "Skopje",
  "Aerodrom",
  "Aračinovo",
  "Berovo",
  "Bitola",
  "Bogdanci",
  "Bogovinje",
  "Bosilovo",
  "Brvenica",
  "Butel",
  "Valandovo",
  "Vasilevo",
  "Vevčani",
  "Veles",
  "Vinica",
  "Vrapčište",
  "Gazi Baba",
  "Gevgelija",
  "Gostivar",
  "Gradsko",
  "Debar",
  "Debarca",
  "Delčevo",
  "Demir Kapija",
  "Demir Hisar",
  "Dojran",
  "Dolneni",
  "Đorče Petrov",
  "Želino",
  "Zelenikovo",
  "Zrnovci",
  "Ilinden",
  "Jegunovce",
  "Kavadarci",
  "Karbinci",
  "Karpoš",
  "Kičevo",
  "Kisela Voda",
  "Kočani",
  "Konče",
  "Kratovo",
  "Kriva Palanka",
  "Krivogaštani",
  "Kruševo",
  "Kumanovo",
  "Lipkovo",
  "Lozovo",
  "Mavrovo i Rostuša",
  "Makedonska Kamenica",
  "Makedonski Brod",
  "Mogila",
  "Negotino",
  "Novaci",
  "Novo Selo",
  "Ohrid",
  "Petrovec",
  "Pehčevo",
  "Plasnica",
  "Prilep",
  "Probištip",
  "Radoviš",
  "Rankovce",
  "Resen",
  "Rosoman",
  "Saraj",
  "Sveti Nikole",
  "Sopište",
  "Staro Nagoričane",
  "Struga",
  "Strumica",
  "Studeničani",
  "Tearce",
  "Tetovo",
  "Centar",
  "Centar Župa",
  "Čair",
  "Čaška",
  "Češinovo-Obleševo",
  "Čučer-Sandevo",
  "Štip",
  "Šuto Orizari",
] as const;

export const PACKAGE_IMAGE_PRESETS = [
  { label: "Artisan Sourdough & Bread", url: "/images/pkg-bread.jpg" },
  { label: "Butter Croissants & Pastry", url: "/images/pkg-pastry.jpg" },
  { label: "Bakery Sweets & Tarts", url: "/images/pkg-sweets.jpg" },
  { label: "Crispy Burek & Simit", url: "/images/pkg-burek.jpg" },
  { label: "Baguettes & Focaccia", url: "/images/pkg-baguette.jpg" },
] as const;

export interface SafeUserDTO {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  city: string | null;
  createdAt: string;
}

export interface BusinessSummaryDTO {
  id: number;
  ownerUserId: number;
  name: string;
  city: string;
  address: string;
  contact: string;
  workingHours: string;
  commissionRate: number;
  status: BusinessStatus;
  description: string | null;
  imageUrl: string | null;
  averageRating: number;
  ratingsCount: number;
  activePackagesCount: number;
  createdAt: string;
}

export interface PackageDTO {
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
  status: PackageStatus;
  imageUrl: string;
  createdAt: string;
}

export interface OrderDTO {
  id: number;
  userId: number;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string | null;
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
    status: PaymentStatus;
    amount: number;
    transactionId: string;
  } | null;
}

export interface RatingDTO {
  id: number;
  userId: number;
  userName: string;
  businessId: number;
  orderId: number | null;
  stars: number;
  comment: string | null;
  createdAt: string;
}
