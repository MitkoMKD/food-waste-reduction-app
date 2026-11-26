import { NextResponse, type NextRequest } from "next/server";
import { getUserProfile } from "@/application/services/userService";
import { handleApiError, requireAuth } from "@/app/api/_lib/http";
import { getAuthTokenFromRequest } from "@/infrastructure/auth/jwt";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const profile = await getUserProfile(authUser.userId);
    const token = await getAuthTokenFromRequest(req);
    return NextResponse.json({ ...profile, token }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
