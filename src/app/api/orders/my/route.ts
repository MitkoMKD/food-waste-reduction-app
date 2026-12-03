import { NextResponse, type NextRequest } from "next/server";
import {
  getBusinessOrders,
  getUserOrders,
} from "@/application/services/orderService";
import { handleApiError, requireAuth } from "@/app/api/_lib/http";
import { DomainError } from "@/domain/rules";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const scope = z.enum(["business", "customer"]).optional().safeParse(
      req.nextUrl.searchParams.get("scope") ?? undefined
    );
    if (!scope.success) {
      throw scope.error;
    }

    if (scope.data === "business") {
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
