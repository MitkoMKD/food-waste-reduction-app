import { NextResponse, type NextRequest } from "next/server";
import { registerUser } from "@/application/services/userService";
import { attachAuthCookie, handleApiError } from "@/app/api/_lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { user, token } = await registerUser(body);
    const response = NextResponse.json({ user, token }, { status: 201 });
    return attachAuthCookie(response, token);
  } catch (error) {
    return handleApiError(error);
  }
}
