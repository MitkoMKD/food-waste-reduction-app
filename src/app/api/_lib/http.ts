import { NextResponse, type NextRequest } from "next/server";
import { DomainError } from "@/domain/rules";
import {
  AUTH_COOKIE_NAME,
  getCurrentJwtUser,
  type JwtUserPayload,
} from "@/infrastructure/auth/jwt";

export function handleApiError(error: unknown) {
  if (error instanceof DomainError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }
  console.error("Unhandled API Error:", error);
  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 }
  );
}

export async function requireAuth(req: NextRequest): Promise<JwtUserPayload> {
  const user = await getCurrentJwtUser(req);
  if (!user) {
    throw new DomainError("Authentication required. Please sign in or pass a valid JWT Bearer token.", 401);
  }
  return user;
}

export function attachAuthCookie(response: NextResponse, token: string) {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
