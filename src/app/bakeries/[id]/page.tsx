import React from "react";
import { notFound } from "next/navigation";
import { getBusinessDetail } from "@/application/services/businessService";
import { BakeryDetailClient } from "@/components/BakeryDetailClient";

export const dynamic = "force-dynamic";

export default async function BakeryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const businessId = Number(id);
  if (!Number.isInteger(businessId) || businessId <= 0) {
    notFound();
  }

  try {
    const detail = await getBusinessDetail(businessId);
    return (
      <BakeryDetailClient
        initialBusiness={detail.business}
        initialPackages={detail.packages}
        initialRatings={detail.ratings}
      />
    );
  } catch {
    notFound();
  }
}
