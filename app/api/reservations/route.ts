import { NextResponse } from "next/server";

import { createReservation } from "@/lib/service-adapter";
import type { ReservationRequest } from "@/lib/booking-types";

function parseReservationRequest(body: Partial<ReservationRequest>): ReservationRequest {
  return {
    kind: body.kind === "flight" ? "flight" : "hotel",
    guestName: typeof body.guestName === "string" && body.guestName.trim() ? body.guestName : "Guest User",
    guestEmail: typeof body.guestEmail === "string" && body.guestEmail.trim() ? body.guestEmail : "guest@example.com",
    offerId: typeof body.offerId === "string" && body.offerId.trim() ? body.offerId : "OFFER-001",
    offerLabel:
      typeof body.offerLabel === "string" && body.offerLabel.trim()
        ? body.offerLabel
        : body.kind === "flight"
          ? "Sample flight itinerary"
          : "Sample hotel stay",
    amount: typeof body.amount === "number" && Number.isFinite(body.amount) ? body.amount : 0,
    notes: typeof body.notes === "string" ? body.notes : undefined
  };
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Partial<ReservationRequest>;
  const result = await createReservation(parseReservationRequest(body));
  return NextResponse.json(result);
}
