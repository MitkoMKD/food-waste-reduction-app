import { NextResponse, type NextRequest } from "next/server";
import { registerBusiness } from "@/application/services/businessService";
import { handleApiError, requireAuth } from "@/app/api/_lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const body = await req.json();
    const business = await registerBusiness(authUser.userId, body);
    return NextResponse.json({ business }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
