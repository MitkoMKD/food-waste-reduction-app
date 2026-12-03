import { NextResponse, type NextRequest } from "next/server";
import { confirmOrderPickup } from "@/application/services/orderService";
import { handleApiError, parseJsonBody, parsePositiveId, requireAuth } from "@/app/api/_lib/http";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireAuth(req);
    const { id } = await context.params;
    const orderId = parsePositiveId(id, "order ID");
    const body = await parseJsonBody(req);

    const order = await confirmOrderPickup(
      authUser.userId,
      authUser.role,
      orderId,
      body
    );
    return NextResponse.json({ order }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
