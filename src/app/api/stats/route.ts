import { NextResponse } from "next/server";
import { getPlatformStats } from "@/application/services/ratingService";
import { handleApiError } from "@/app/api/_lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const stats = await getPlatformStats();
    return NextResponse.json(stats, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
