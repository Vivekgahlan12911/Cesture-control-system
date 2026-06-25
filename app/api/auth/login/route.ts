import { NextResponse } from "next/server";

import { loginAgent } from "@/lib/service-adapter";
import type { AuthRequest } from "@/lib/booking-types";

function parseAuthRequest(body: Partial<AuthRequest>): AuthRequest {
  return {
    email: typeof body.email === "string" && body.email.trim() ? body.email : "agent@skystay.com",
    password: typeof body.password === "string" && body.password.trim() ? body.password : "demo-pass"
  };
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Partial<AuthRequest>;
  const result = await loginAgent(parseAuthRequest(body));
  return NextResponse.json(result);
}
