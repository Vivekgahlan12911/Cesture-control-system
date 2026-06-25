import { NextResponse } from "next/server";

import { searchFlightOffers, searchHotelOffers } from "@/lib/service-adapter";
import type { FlightSearchInput, HotelSearchInput } from "@/lib/booking-types";

type SearchPayload =
  | ({ kind?: "hotel" } & Partial<HotelSearchInput>)
  | ({ kind: "flight" } & Partial<FlightSearchInput>);

function parseHotelInput(body: Partial<HotelSearchInput>): HotelSearchInput {
  return {
    city: typeof body.city === "string" ? body.city : "Goa",
    checkIn: typeof body.checkIn === "string" ? body.checkIn : "2026-07-12",
    checkOut: typeof body.checkOut === "string" ? body.checkOut : "2026-07-15",
    guests: typeof body.guests === "number" ? body.guests : 2,
    rooms: typeof body.rooms === "number" ? body.rooms : 1
  };
}

function parseFlightInput(body: Partial<FlightSearchInput>): FlightSearchInput {
  return {
    origin: typeof body.origin === "string" ? body.origin : "Delhi",
    destination: typeof body.destination === "string" ? body.destination : "Dubai",
    departDate: typeof body.departDate === "string" ? body.departDate : "2026-07-20",
    returnDate: typeof body.returnDate === "string" ? body.returnDate : "2026-07-27",
    passengers: typeof body.passengers === "number" ? body.passengers : 2
  };
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as SearchPayload;

  if (body.kind === "flight") {
    const result = await searchFlightOffers(parseFlightInput(body));
    return NextResponse.json(result);
  }

  const result = await searchHotelOffers(parseHotelInput(body));
  return NextResponse.json(result);
}
