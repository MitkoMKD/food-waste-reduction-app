import { NextResponse, type NextRequest } from "next/server";
import { createOrder } from "@/application/services/orderService";
import { handleApiError, parseJsonBody, requireAuth } from "@/app/api/_lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const body = await parseJsonBody(req);
    const order = await createOrder(authUser.userId, body);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
