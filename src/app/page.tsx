import React from "react";
import { listPackages } from "@/application/services/packageService";
import { getPlatformStats } from "@/application/services/ratingService";
import { MarketplaceClient } from "@/components/MarketplaceClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [initialPackages, initialStats] = await Promise.all([
    listPackages(),
    getPlatformStats(),
  ]);

  return (
    <MarketplaceClient
      initialPackages={initialPackages}
      initialStats={initialStats}
    />
  );
}
