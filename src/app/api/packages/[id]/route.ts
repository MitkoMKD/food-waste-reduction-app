import { NextResponse, type NextRequest } from "next/server";
import {
  deletePackage,
  updatePackage,
} from "@/application/services/packageService";
import { handleApiError, parseJsonBody, parsePositiveId, requireAuth } from "@/app/api/_lib/http";
import { DomainError } from "@/domain/rules";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireAuth(req);
    if (authUser.role !== "Business") {
      throw new DomainError("Only Business accounts can update packages", 403);
    }
    const { id } = await context.params;
    const packageId = parsePositiveId(id, "package ID");
    const body = await parseJsonBody(req);
    const updated = await updatePackage(authUser.userId, packageId, body);
    return NextResponse.json({ package: updated }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireAuth(req);
    if (authUser.role !== "Business") {
      throw new DomainError("Only Business accounts can delete packages", 403);
    }
    const { id } = await context.params;
    const packageId = parsePositiveId(id, "package ID");
    const result = await deletePackage(authUser.userId, packageId);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
