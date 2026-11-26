import { NextResponse, type NextRequest } from "next/server";
import {
  getBusinessOrders,
  getUserOrders,
} from "@/application/services/orderService";
import { handleApiError, requireAuth } from "@/app/api/_lib/http";
import { DomainError } from "@/domain/rules";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const scope = req.nextUrl.searchParams.get("scope");

    if (scope === "business") {
      if (authUser.role !== "Business") {
        throw new DomainError(
          "Only Business accounts can view incoming bakery orders",
          403
        );
      }
      const orders = await getBusinessOrders(authUser.userId);
      return NextResponse.json({ orders }, { status: 200 });
    }

    const orders = await getUserOrders(authUser.userId);
    return NextResponse.json({ orders }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
