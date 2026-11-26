import { NextResponse, type NextRequest } from "next/server";
import { getBusinessDetail } from "@/application/services/businessService";
import { handleApiError } from "@/app/api/_lib/http";
import { DomainError } from "@/domain/rules";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const businessId = Number(id);
    if (!Number.isInteger(businessId) || businessId <= 0) {
      throw new DomainError("Invalid business ID", 400);
    }
    const detail = await getBusinessDetail(businessId);
    return NextResponse.json(detail, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
