import { NextResponse, type NextRequest } from "next/server";
import { createRating } from "@/application/services/ratingService";
import { handleApiError, requireAuth } from "@/app/api/_lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const body = await req.json();
    const rating = await createRating(authUser.userId, body);
    return NextResponse.json({ rating }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
