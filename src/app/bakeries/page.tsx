import React from "react";
import { listBusinesses } from "@/application/services/businessService";
import { BakeriesClient } from "@/components/BakeriesClient";

export const dynamic = "force-dynamic";

export default async function BakeriesPage() {
  const businesses = await listBusinesses();
  return <BakeriesClient initialBusinesses={businesses} />;
}
