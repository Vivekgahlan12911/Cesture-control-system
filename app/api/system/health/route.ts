import { NextResponse } from "next/server";

import { getServiceHealthSnapshot } from "@/lib/service-adapter";

export async function GET() {
  const services = await getServiceHealthSnapshot();
  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    services
  });
}
