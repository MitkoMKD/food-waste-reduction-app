import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const spec = {
    openapi: "3.0.3",
    info: {
      title: "CrumbSave — Food Waste Reduction REST API",
      version: "1.0.0",
      description:
        "Clean Architecture MVP API for rescuing surplus bakery & patisserie food packages. Supports JWT Bearer Authentication, Role-Based Access Control (Customer & Business), PostgreSQL persistence via Drizzle ORM, transactional inventory reservation, Cash & Card (Stripe-ready) payments, and bakery ratings.",
    },
    servers: [{ url: "/", description: "Current Application Server" }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        UserRegister: {
          type: "object",
          required: ["name", "email", "password"],
          properties: {
            name: { type: "string", example: "Elena Petrova" },
            email: { type: "string", format: "email", example: "elena@example.com" },
            password: { type: "string", example: "Secret123!" },
            role: { type: "string", enum: ["Customer", "Business"], default: "Customer" },
            phone: { type: "string", example: "+389 70 111 222" },
            city: { type: "string", example: "Skopje" },
          },
        },
        UserLogin: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", example: "ana@crumbsave.app" },
            password: { type: "string", example: "Customer123!" },
          },
        },
        BusinessRegister: {
          type: "object",
          required: ["name", "city", "address", "contact", "workingHours"],
          properties: {
            name: { type: "string", example: "Pekara Sonce" },
            city: { type: "string", example: "Skopje" },
            address: { type: "string", example: "Ul. Makedonija 12" },
            contact: { type: "string", example: "+389 2 300 1122" },
            workingHours: { type: "string", example: "06:30 – 21:00" },
            commissionRate: { type: "number", example: 15 },
            description: { type: "string", example: "Fresh daily bread & warm pastries" },
          },
        },
        PackageCreate: {
          type: "object",
          required: ["title", "category", "price", "discountPrice", "pickupStart", "pickupEnd", "quantity"],
          properties: {
            title: { type: "string", example: "Evening Sourdough Surprise Bag" },
            description: { type: "string", example: "1 artisan loaf + 3 crusty rolls" },
            category: { type: "string", enum: ["Bread", "Pastry", "Sweets"] },
            price: { type: "number", example: 10.0 },
            discountPrice: { type: "number", example: 3.5 },
            pickupStart: { type: "string", example: "19:00" },
            pickupEnd: { type: "string", example: "21:00" },
            quantity: { type: "integer", example: 4 },
          },
        },
        OrderCreate: {
          type: "object",
          required: ["packageId"],
          properties: {
            packageId: { type: "integer", example: 1 },
            quantity: { type: "integer", default: 1, example: 1 },
            paymentMethod: { type: "string", enum: ["Cash", "Card"], default: "Cash" },
          },
        },
        RatingCreate: {
          type: "object",
          required: ["businessId", "stars"],
          properties: {
            businessId: { type: "integer", example: 1 },
            stars: { type: "integer", minimum: 1, maximum: 5, example: 5 },
            comment: { type: "string", example: "Fresh warm bread and super friendly staff!" },
          },
        },
      },
    },
    paths: {
      "/api/users/register": {
        post: {
          tags: ["Users"],
          summary: "Register a new Customer or Business user",
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/UserRegister" } } },
          },
          responses: { "201": { description: "User created and JWT returned" } },
        },
      },
      "/api/users/login": {
        post: {
          tags: ["Users"],
          summary: "Authenticate and obtain JWT Bearer token",
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/UserLogin" } } },
          },
          responses: { "200": { description: "Authenticated user and JWT token" } },
        },
      },
      "/api/users/me": {
        get: {
          tags: ["Users"],
          summary: "Get authenticated user profile, owned bakery, and impact stats",
          security: [{ bearerAuth: [] }],
          responses: { "200": { description: "Current user details" } },
        },
      },
      "/api/businesses/register": {
        post: {
          tags: ["Businesses"],
          summary: "Register a bakery (requires Business role)",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/BusinessRegister" } } },
          },
          responses: { "201": { description: "Bakery registered" } },
        },
      },
      "/api/businesses": {
        get: {
          tags: ["Businesses"],
          summary: "List all participating bakeries",
          parameters: [{ name: "city", in: "query", schema: { type: "string" } }],
          responses: { "200": { description: "Array of bakeries with ratings" } },
        },
      },
      "/api/businesses/{id}": {
        get: {
          tags: ["Businesses"],
          summary: "Get bakery details, surplus packages, and customer ratings",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: { "200": { description: "Detailed bakery view" } },
        },
      },
      "/api/packages": {
        get: {
          tags: ["Packages"],
          summary: "List active surplus packages with city, category, and pickup time filters",
          parameters: [
            { name: "city", in: "query", schema: { type: "string" } },
            { name: "category", in: "query", schema: { type: "string", enum: ["Bread", "Pastry", "Sweets"] } },
            { name: "time", in: "query", schema: { type: "string", description: "evening | late | HH:MM" } },
            { name: "search", in: "query", schema: { type: "string" } },
          ],
          responses: { "200": { description: "Filtered list of active packages" } },
        },
        post: {
          tags: ["Packages"],
          summary: "Publish a new surplus package (Business role only)",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/PackageCreate" } } },
          },
          responses: { "201": { description: "Package created" } },
        },
      },
      "/api/packages/{id}": {
        put: {
          tags: ["Packages"],
          summary: "Update a surplus package (owning Business only)",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: { "200": { description: "Updated package" } },
        },
        delete: {
          tags: ["Packages"],
          summary: "Delete a surplus package (owning Business only)",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: { "200": { description: "Package deleted" } },
        },
      },
      "/api/orders": {
        post: {
          tags: ["Orders"],
          summary: "Reserve a surplus package and create Order + Payment transactionally",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/OrderCreate" } } },
          },
          responses: { "201": { description: "Order reserved with pickup verification code" } },
        },
      },
      "/api/orders/my": {
        get: {
          tags: ["Orders"],
          summary: "Get current user's orders (or incoming bakery orders with ?scope=business)",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "scope", in: "query", schema: { type: "string", enum: ["customer", "business"] } }],
          responses: { "200": { description: "List of orders with payment status" } },
        },
      },
      "/api/orders/{id}/pickup": {
        put: {
          tags: ["Orders"],
          summary: "Confirm pickup of a reserved order (settles Cash payments to Paid)",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: { "200": { description: "Order marked as PickedUp" } },
        },
      },
      "/api/ratings": {
        post: {
          tags: ["Ratings"],
          summary: "Submit a 1-5 star rating and review for a bakery",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/RatingCreate" } } },
          },
          responses: { "201": { description: "Rating submitted" } },
        },
      },
      "/api/health": {
        get: {
          tags: ["System"],
          summary: "Verify API and PostgreSQL database connectivity",
          responses: { "200": { description: "{ ok: true }" } },
        },
      },
    },
  };

  return NextResponse.json(spec, { status: 200 });
}
