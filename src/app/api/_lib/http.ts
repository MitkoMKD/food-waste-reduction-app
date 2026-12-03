import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { DomainError } from "@/domain/rules";
import {
  AUTH_COOKIE_NAME,
  getCurrentJwtUser,
  type JwtUserPayload,
} from "@/infrastructure/auth/jwt";

export function handleApiError(error: unknown) {
  if (error instanceof z.ZodError) {
    const issue = error.issues[0];
    return NextResponse.json(
      { error: issue?.message ?? "Invalid request", issues: error.issues },
      { status: 400 }
    );
  }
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

export async function parseJsonBody(req: NextRequest): Promise<unknown> {
  const text = await req.text();
  if (!text.trim()) {
    throw new DomainError("Request body is required", 400);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new DomainError("Invalid JSON body", 400);
  }
}

export function parsePositiveId(value: string, label = "ID"): number {
  if (!/^\d+$/.test(value)) {
    throw new DomainError(`Invalid ${label}`, 400);
  }
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new DomainError(`Invalid ${label}`, 400);
  }
  return id;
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
