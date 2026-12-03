import { NextResponse, type NextRequest } from "next/server";
import { listBusinesses } from "@/application/services/businessService";
import { handleApiError } from "@/app/api/_lib/http";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const city = req.nextUrl.searchParams.get("city") ?? undefined;
    const parsedCity = z.string().trim().max(60).optional().safeParse(city);
    if (!parsedCity.success) {
      throw parsedCity.error;
    }
    const businesses = await listBusinesses({ city: parsedCity.data });
    return NextResponse.json({ businesses }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
