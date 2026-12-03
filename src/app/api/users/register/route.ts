import { NextResponse, type NextRequest } from "next/server";
import { registerUser } from "@/application/services/userService";
import { attachAuthCookie, handleApiError, parseJsonBody } from "@/app/api/_lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await parseJsonBody(req);
    const { user, token } = await registerUser(body);
    const response = NextResponse.json({ user, token }, { status: 201 });
    return attachAuthCookie(response, token);
  } catch (error) {
    return handleApiError(error);
  }
}
