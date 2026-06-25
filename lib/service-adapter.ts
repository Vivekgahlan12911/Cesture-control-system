import "server-only";

import { randomUUID } from "crypto";

import {
  buildDemoSnapshot,
  filterFlightOffers,
  filterHotelOffers,
  formatMoney
} from "./booking-data";
import type {
  AuthRequest,
  AuthResponse,
  BookingKind,
  BookingSnapshot,
  FlightOffer,
  FlightSearchInput,
  HotelOffer,
  HotelSearchInput,
  ReservationItem,
  ReservationRequest,
  ReservationResponse,
  SearchResponse,
  ServiceHealth,
  ServiceKey,
  ServiceStatus
} from "./booking-types";

type ServiceConfig = {
  label: string;
  env: string;
  healthPath: string;
  loginPath?: string;
  searchPath?: string;
  reservationPath?: string;
  paymentPath?: string;
  holdPath?: string;
};

const SERVICE_CONFIG: Record<ServiceKey, ServiceConfig> = {
  auth: {
    label: "Authentication",
    env: "AUTH_SERVICE_URL",
    healthPath: "/health",
    loginPath: "/login"
  },
  booking: {
    label: "Booking",
    env: "BOOKING_SERVICE_URL",
    healthPath: "/health",
    reservationPath: "/reservations"
  },
  payment: {
    label: "Payment",
    env: "PAYMENT_SERVICE_URL",
    healthPath: "/health",
    paymentPath: "/payments"
  },
  inventory: {
    label: "Inventory",
    env: "INVENTORY_SERVICE_URL",
    healthPath: "/health",
    searchPath: "/search",
    holdPath: "/hold"
  }
};

function readServiceBaseUrl(service: ServiceKey) {
  const value = process.env[SERVICE_CONFIG[service].env];
  return value?.trim() || null;
}

function buildUrl(baseUrl: string, path: string) {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

function normalizeStatus(value: unknown, fallback: ServiceStatus = "online"): ServiceStatus {
  if (value === "online" || value === "degraded" || value === "offline" || value === "demo") {
    return value;
  }
  return fallback;
}

async function requestJson<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 2500
): Promise<{ ok: boolean; status: number; latencyMs: number; data: T | null; error?: string }> {
  const controller = new AbortController();
  const headers = new Headers(init.headers);

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();

  try {
    const response = await fetch(url, {
      ...init,
      headers,
      cache: "no-store",
      signal: controller.signal
    });

    const latencyMs = Date.now() - started;

    let data: T | null = null;
    try {
      data = (await response.json()) as T;
    } catch {
      data = null;
    }

    return {
      ok: response.ok,
      status: response.status,
      latencyMs,
      data
    };
  } catch (error) {
    const latencyMs = Date.now() - started;
    return {
      ok: false,
      status: 0,
      latencyMs,
      data: null as T | null,
      error: error instanceof Error ? error.message : "Request failed"
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function probeService(service: ServiceKey): Promise<ServiceHealth> {
  const config = SERVICE_CONFIG[service];
  const baseUrl = readServiceBaseUrl(service);

  if (!baseUrl) {
    return {
      key: service,
      label: config.label,
      endpoint: "Demo mode",
      status: "demo",
      latencyMs: 0,
      note: `Set ${config.env} to connect the live ${config.label.toLowerCase()} service.`
    };
  }

  const endpoint = buildUrl(baseUrl, config.healthPath);
  const response = await requestJson<{ status?: string; message?: string; note?: string }>(endpoint, {
    method: "GET"
  });

  if (response.error) {
    return {
      key: service,
      label: config.label,
      endpoint,
      status: "offline",
      latencyMs: response.latencyMs,
      note: response.error
    };
  }

  if (!response.ok) {
    return {
      key: service,
      label: config.label,
      endpoint,
      status: "degraded",
      latencyMs: response.latencyMs,
      note: `Health check returned HTTP ${response.status}.`
    };
  }

  const payload = response.data;
  return {
    key: service,
    label: config.label,
    endpoint,
    status: normalizeStatus(payload?.status ?? "online"),
    latencyMs: response.latencyMs,
    note: payload?.message ?? payload?.note ?? `Connected to the ${config.label.toLowerCase()} service.`
  };
}

export async function getServiceHealthSnapshot() {
  return Promise.all([probeService("auth"), probeService("booking"), probeService("payment"), probeService("inventory")]);
}

async function tryLiveSearch<TOffer>(
  service: "inventory",
  path: string,
  payload: unknown
): Promise<{ source: "live"; message: string; offers: TOffer[] } | null> {
  const baseUrl = readServiceBaseUrl(service);
  if (!baseUrl) {
    return null;
  }

  const response = await requestJson<{
    offers?: TOffer[];
    results?: TOffer[];
    message?: string;
  }>(buildUrl(baseUrl, path), {
    method: "POST",
    body: JSON.stringify(payload)
  });

  if (!response.ok || response.error) {
    return null;
  }

  const offers = response.data?.offers ?? response.data?.results;
  if (!Array.isArray(offers)) {
    return null;
  }

  return {
    source: "live",
    message: response.data?.message ?? "Live inventory loaded.",
    offers
  };
}

export async function searchHotelOffers(input: HotelSearchInput): Promise<SearchResponse<HotelOffer>> {
  const live = await tryLiveSearch<HotelOffer>("inventory", SERVICE_CONFIG.inventory.searchPath ?? "/search", {
    kind: "hotel",
    ...input
  });

  if (live) {
    return {
      source: live.source,
      message: live.message,
      query: {
        city: input.city,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        guests: input.guests,
        rooms: input.rooms
      },
      offers: live.offers
    };
  }

  return {
    source: "demo",
    message: "Demo hotel inventory loaded from local sample data.",
    query: {
      city: input.city,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guests: input.guests,
      rooms: input.rooms
    },
    offers: filterHotelOffers(input.city, input.rooms, input.guests)
  };
}

export async function searchFlightOffers(input: FlightSearchInput): Promise<SearchResponse<FlightOffer>> {
  const live = await tryLiveSearch<FlightOffer>("inventory", SERVICE_CONFIG.inventory.searchPath ?? "/search", {
    kind: "flight",
    ...input
  });

  if (live) {
    return {
      source: live.source,
      message: live.message,
      query: {
        origin: input.origin,
        destination: input.destination,
        departDate: input.departDate,
        returnDate: input.returnDate,
        passengers: input.passengers
      },
      offers: live.offers
    };
  }

  return {
    source: "demo",
    message: "Demo flight inventory loaded from local sample data.",
    query: {
      origin: input.origin,
      destination: input.destination,
      departDate: input.departDate,
      returnDate: input.returnDate,
      passengers: input.passengers
    },
    offers: filterFlightOffers(input.origin, input.destination, input.passengers)
  };
}

function makeDemoReservation(
  request: ReservationRequest,
  bookingReference: string,
  paymentStatus: ReservationResponse["paymentStatus"],
  inventoryStatus: ReservationResponse["inventoryStatus"]
) {
  const reservation: ReservationItem = {
    id: bookingReference,
    kind: request.kind,
    route: request.offerLabel,
    guest: request.guestName,
    status: paymentStatus === "pending" ? "On hold" : "Confirmed",
    total: formatMoney(request.amount),
    channel: "Travel desk",
    dateRange: request.kind === "hotel" ? "Booked for selected stay" : "Booked for selected itinerary"
  };

  return reservation;
}

async function callBookingOrFallback(
  request: ReservationRequest,
  bookingReference: string
): Promise<{ live: boolean; bookingReference: string; message: string }> {
  const baseUrl = readServiceBaseUrl("booking");
  if (!baseUrl) {
    return {
      live: false,
      bookingReference,
      message: "Booking service is running in demo mode."
    };
  }

  const response = await requestJson<{ bookingReference?: string; id?: string; message?: string }>(
    buildUrl(baseUrl, SERVICE_CONFIG.booking.reservationPath ?? "/reservations"),
    {
      method: "POST",
      body: JSON.stringify(request)
    }
  );

  if (!response.ok || response.error) {
    return {
      live: false,
      bookingReference,
      message: `Booking service fallback: ${response.error ?? `HTTP ${response.status}`}.`
    };
  }

  const liveBookingReference = response.data?.bookingReference ?? response.data?.id ?? bookingReference;
  return {
    live: true,
    bookingReference: liveBookingReference,
    message: response.data?.message ?? "Booking recorded by the live booking service."
  };
}

async function callPaymentOrFallback(request: ReservationRequest) {
  const baseUrl = readServiceBaseUrl("payment");
  if (!baseUrl) {
    return {
      live: false,
      message: "Payment service is running in demo mode."
    };
  }

  const response = await requestJson<{ paymentStatus?: string; message?: string }>(
    buildUrl(baseUrl, SERVICE_CONFIG.payment.paymentPath ?? "/payments"),
    {
      method: "POST",
      body: JSON.stringify(request)
    }
  );

  if (!response.ok || response.error) {
    return {
      live: false,
      message: `Payment service fallback: ${response.error ?? `HTTP ${response.status}`}.`
    };
  }

  return {
    live: true,
    message: response.data?.message ?? "Payment captured by the live payment service."
  };
}

async function callInventoryHoldOrFallback(request: ReservationRequest) {
  const baseUrl = readServiceBaseUrl("inventory");
  if (!baseUrl) {
    return {
      live: false,
      message: "Inventory service is running in demo mode."
    };
  }

  const response = await requestJson<{ holdReference?: string; message?: string }>(
    buildUrl(baseUrl, SERVICE_CONFIG.inventory.holdPath ?? "/hold"),
    {
      method: "POST",
      body: JSON.stringify(request)
    }
  );

  if (!response.ok || response.error) {
    return {
      live: false,
      message: `Inventory service fallback: ${response.error ?? `HTTP ${response.status}`}.`
    };
  }

  return {
    live: true,
    message: response.data?.message ?? "Inventory hold created by the live inventory service."
  };
}

export async function loginAgent(request: AuthRequest): Promise<AuthResponse> {
  const baseUrl = readServiceBaseUrl("auth");

  if (baseUrl) {
    const response = await requestJson<{
      token?: string;
      role?: string;
      userName?: string;
      message?: string;
    }>(buildUrl(baseUrl, SERVICE_CONFIG.auth.loginPath ?? "/login"), {
      method: "POST",
      body: JSON.stringify(request)
    });

    if (response.ok && !response.error) {
      return {
        source: "live",
        message: response.data?.message ?? "Authenticated through the live auth service.",
        role: normalizeRole(response.data?.role),
        token: response.data?.token ?? `live-${request.email.replace(/[^a-z0-9]/gi, "").slice(0, 8).toLowerCase()}`,
        userName:
          response.data?.userName ??
          request.email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
      };
    }
  }

  const userName = request.email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
  const role: AuthResponse["role"] = request.email.includes("admin")
    ? "admin"
    : request.email.includes("agent")
      ? "agent"
      : "guest";

  return {
    source: "demo",
    message: "Demo login succeeded. Connect AUTH_SERVICE_URL to validate real credentials.",
    role,
    token: `demo-${request.email.replace(/[^a-z0-9]/gi, "").slice(0, 8).toLowerCase() || "guest"}`,
    userName
  };
}

function normalizeRole(value: unknown): AuthResponse["role"] {
  if (value === "admin" || value === "agent" || value === "guest") {
    return value;
  }

  return "agent";
}

function buildReference(prefix: string) {
  return `${prefix}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

export async function createReservation(request: ReservationRequest): Promise<ReservationResponse> {
  const bookingReference = buildReference("BR");
  const inventory = await callInventoryHoldOrFallback(request);
  const booking = await callBookingOrFallback(request, bookingReference);
  const payment = await callPaymentOrFallback(request);

  const paymentStatus: ReservationResponse["paymentStatus"] = payment.live ? "captured" : booking.live ? "authorized" : "pending";
  const inventoryStatus: ReservationResponse["inventoryStatus"] = inventory.live ? "reserved" : "held";

  const reservation = makeDemoReservation(request, booking.bookingReference, paymentStatus, inventoryStatus);
  const live = inventory.live || booking.live || payment.live;

  return {
    source: live ? "live" : "demo",
    message: live
      ? "Reservation sent through the connected booking pipeline."
      : "Reservation completed in demo mode.",
    confirmationId: buildReference("CNF"),
    bookingReference: booking.bookingReference,
    paymentStatus,
    inventoryStatus,
    reservation,
    steps: [inventory.message, booking.message, payment.message]
  };
}

export async function getDashboardSnapshot(): Promise<BookingSnapshot> {
  const serviceHealth = await getServiceHealthSnapshot();
  return buildDemoSnapshot(serviceHealth);
}
