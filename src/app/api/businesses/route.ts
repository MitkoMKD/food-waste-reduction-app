import { NextResponse, type NextRequest } from "next/server";
import { listBusinesses } from "@/application/services/businessService";
import { handleApiError } from "@/app/api/_lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const city = req.nextUrl.searchParams.get("city") ?? undefined;
    const businesses = await listBusinesses({ city });
    return NextResponse.json({ businesses }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
