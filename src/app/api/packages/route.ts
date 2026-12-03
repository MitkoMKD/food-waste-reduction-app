import { NextResponse, type NextRequest } from "next/server";
import {
  createPackage,
  listPackages,
} from "@/application/services/packageService";
import { handleApiError, parseJsonBody, parsePositiveId, requireAuth } from "@/app/api/_lib/http";
import { DomainError } from "@/domain/rules";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const businessIdParam = sp.get("businessId");
    const includeAll = sp.get("includeAll") === "true";

    const search = sp.get("search");
    if (search && search.length > 100) {
      throw new DomainError("Search query is too long", 400);
    }

    let businessId: number | undefined;
    if (businessIdParam) {
      businessId = parsePositiveId(businessIdParam, "business ID");
    }

    const includeAllValue = sp.get("includeAll");
    if (includeAllValue !== null && includeAllValue !== "true" && includeAllValue !== "false") {
      throw new DomainError("includeAll must be true or false", 400);
    }

    const packages = await listPackages({
      city: sp.get("city") ?? undefined,
      category: sp.get("category") ?? undefined,
      time: sp.get("time") ?? undefined,
      search: sp.get("search") ?? undefined,
      businessId,
      includeAll,
    });

    return NextResponse.json({ packages }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    if (authUser.role !== "Business") {
      throw new DomainError(
        "Only Business accounts can publish surplus packages",
        403
      );
    }
    const body = await parseJsonBody(req);
    const pkg = await createPackage(authUser.userId, body);
    return NextResponse.json({ package: pkg }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
