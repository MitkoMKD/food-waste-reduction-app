import { NextResponse, type NextRequest } from "next/server";
import { confirmOrderPickup } from "@/application/services/orderService";
import { handleApiError, requireAuth } from "@/app/api/_lib/http";
import { DomainError } from "@/domain/rules";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireAuth(req);
    const { id } = await context.params;
    const orderId = Number(id);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw new DomainError("Invalid order ID", 400);
    }

    let body: unknown = {};
    try {
      const text = await req.text();
      if (text.trim().length > 0) {
        body = JSON.parse(text);
      }
    } catch {
      body = {};
    }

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
