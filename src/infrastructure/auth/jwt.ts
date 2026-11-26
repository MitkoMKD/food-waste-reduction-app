import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { UserRole } from "@/domain/entities";

export const AUTH_COOKIE_NAME = "crumbsave_jwt";

const JWT_SECRET_RAW =
  process.env.JWT_SECRET || "crumbsave-food-waste-reduction-jwt-secret-key-2026";
const JWT_SECRET = new TextEncoder().encode(JWT_SECRET_RAW);

export interface JwtUserPayload {
  userId: number;
  email: string;
  role: UserRole;
  name: string;
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, 10);
}

export async function verifyPassword(
  plainPassword: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hash);
}

export async function signJwtToken(payload: JwtUserPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(payload.userId))
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);
}

export async function verifyJwtToken(
  token: string
): Promise<JwtUserPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const userId = Number(payload.userId ?? payload.sub);
    const email = typeof payload.email === "string" ? payload.email : "";
    const role = payload.role === "Business" ? "Business" : "Customer";
    const name = typeof payload.name === "string" ? payload.name : "";
    if (!Number.isFinite(userId) || !email) return null;
    return { userId, email, role, name };
  } catch {
    return null;
  }
}

export async function getAuthTokenFromRequest(
  req?: NextRequest
): Promise<string | null> {
  if (req) {
    const authHeader = req.headers.get("authorization");
    if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
      return authHeader.slice(7).trim();
    }
    const cookieFromReq = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (cookieFromReq) return cookieFromReq;
  }

  try {
    const cookieStore = await cookies();
    return cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null;
  } catch {
    return null;
  }
}

export async function getCurrentJwtUser(
  req?: NextRequest
): Promise<JwtUserPayload | null> {
  const token = await getAuthTokenFromRequest(req);
  if (!token) return null;
  return verifyJwtToken(token);
}
