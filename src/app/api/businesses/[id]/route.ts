import { NextResponse, type NextRequest } from "next/server";
import { getBusinessDetail } from "@/application/services/businessService";
import { handleApiError, parsePositiveId } from "@/app/api/_lib/http";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const businessId = parsePositiveId(id, "business ID");
    const detail = await getBusinessDetail(businessId);
    return NextResponse.json(detail, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
