import type {
  ActivityItem,
  AlertItem,
  ApiContractItem,
  BookingSnapshot,
  FlightOffer,
  HotelOffer,
  MetricCard,
  ReservationItem,
  ServiceHealth,
  WorkflowStep
} from "./booking-types";

export const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

export function formatMoney(amount: number) {
  return usdFormatter.format(amount);
}

export const demoHotelOffers: HotelOffer[] = [
  {
    id: "HTL-GOA-101",
    property: "Harborlight Grand",
    city: "Goa",
    rating: 4.8,
    nightlyRate: 280,
    roomsLeft: 6,
    cancellation: "Free cancellation until 48h before arrival",
    perks: ["Beach transfer", "Ocean breakfast", "Late checkout"]
  },
  {
    id: "HTL-DEL-204",
    property: "Cityline Suites",
    city: "New Delhi",
    rating: 4.6,
    nightlyRate: 190,
    roomsLeft: 12,
    cancellation: "Free cancellation until 24h before arrival",
    perks: ["Airport pickup", "Meeting rooms", "Fast Wi-Fi"]
  },
  {
    id: "HTL-MAN-331",
    property: "Alpine Atrium",
    city: "Manali",
    rating: 4.7,
    nightlyRate: 220,
    roomsLeft: 5,
    cancellation: "Free cancellation until 72h before arrival",
    perks: ["Mountain views", "Spa access", "Breakfast included"]
  },
  {
    id: "HTL-MUM-408",
    property: "Riviera Central",
    city: "Mumbai",
    rating: 4.5,
    nightlyRate: 260,
    roomsLeft: 9,
    cancellation: "Flexible change window up to 12h before check-in",
    perks: ["City transfer", "Rooftop lounge", "Early check-in"]
  }
];

export const demoFlightOffers: FlightOffer[] = [
  {
    id: "FLT-6E-231",
    airline: "IndiGo",
    route: "Delhi -> Dubai",
    depart: "09:45",
    arrive: "11:55",
    fare: 420,
    seatsLeft: 18,
    cabin: "Economy Flex",
    stops: "Nonstop"
  },
  {
    id: "FLT-EK-512",
    airline: "Emirates",
    route: "Mumbai -> Singapore",
    depart: "21:20",
    arrive: "05:10",
    fare: 610,
    seatsLeft: 9,
    cabin: "Premium Economy",
    stops: "Nonstop"
  },
  {
    id: "FLT-UK-845",
    airline: "Vistara",
    route: "Bengaluru -> Doha",
    depart: "06:40",
    arrive: "09:05",
    fare: 530,
    seatsLeft: 14,
    cabin: "Economy Plus",
    stops: "Nonstop"
  },
  {
    id: "FLT-AK-188",
    airline: "AirAsia",
    route: "Chennai -> Kuala Lumpur",
    depart: "13:15",
    arrive: "18:05",
    fare: 340,
    seatsLeft: 21,
    cabin: "Saver",
    stops: "Nonstop"
  }
];

export const demoReservations: ReservationItem[] = [
  {
    id: "RSV-H-2041",
    kind: "hotel",
    route: "Harborlight Grand, Goa",
    guest: "Aarav Mehta",
    status: "Confirmed",
    total: "$840",
    channel: "Corporate portal",
    dateRange: "12 Jul - 15 Jul"
  },
  {
    id: "RSV-F-2042",
    kind: "flight",
    route: "Delhi -> Dubai",
    guest: "Maya Singh",
    status: "On hold",
    total: "$420",
    channel: "Agent desk",
    dateRange: "20 Jul"
  },
  {
    id: "RSV-H-2043",
    kind: "hotel",
    route: "Alpine Atrium, Manali",
    guest: "Sofia Khan",
    status: "Awaiting payment",
    total: "$1,760",
    channel: "Direct site",
    dateRange: "24 Jul - 28 Jul"
  },
  {
    id: "RSV-F-2044",
    kind: "flight",
    route: "Mumbai -> Singapore",
    guest: "Noah Patel",
    status: "Confirmed",
    total: "$1,220",
    channel: "OTA feed",
    dateRange: "31 Jul"
  }
];

export const demoAlerts: AlertItem[] = [
  {
    label: "Low room stock",
    value: "6 rooms",
    detail: "Harborlight Grand is the first property to run low on inventory.",
    kind: "warning"
  },
  {
    label: "Seat pressure",
    value: "9 seats",
    detail: "Emirates EK 512 needs attention before the next batch release.",
    kind: "critical"
  },
  {
    label: "Payments pending",
    value: "$4.1K",
    detail: "Three reservations are waiting for payment capture.",
    kind: "info"
  },
  {
    label: "Auth mode",
    value: "Demo",
    detail: "Swap to a live AUTH_SERVICE_URL to validate agents against your own backend.",
    kind: "info"
  }
];

export const demoActivity: ActivityItem[] = [
  {
    time: "09:10",
    title: "Agent login validated",
    detail: "The auth service accepted a front-desk login and created a session."
  },
  {
    time: "09:20",
    title: "Inventory refreshed",
    detail: "A room release synced into the inventory service and reopened six rooms."
  },
  {
    time: "09:48",
    title: "Payment captured",
    detail: "The payment service captured the card hold for reservation RSV-H-2043."
  },
  {
    time: "10:02",
    title: "Itinerary issued",
    detail: "Booking service confirmed a flight itinerary with a live booking reference."
  }
];

export const workflowSteps: WorkflowStep[] = [
  {
    title: "Authenticate the agent",
    detail: "Auth service verifies the desk user before any reservation mutation can happen."
  },
  {
    title: "Search the inventory",
    detail: "Inventory service returns hotel rooms and flight seats across the requested dates."
  },
  {
    title: "Create the booking",
    detail: "Booking service stores the reservation, traveler details, and itinerary metadata."
  },
  {
    title: "Capture payment",
    detail: "Payment service authorizes or settles the transaction and returns a ledger reference."
  },
  {
    title: "Update stock",
    detail: "Inventory service marks the room or seat as held, reserved, or released."
  }
];

export const apiContract: ApiContractItem[] = [
  {
    service: "auth",
    method: "GET",
    path: "/health",
    summary: "Checks whether the authentication service is reachable."
  },
  {
    service: "auth",
    method: "POST",
    path: "/login",
    summary: "Validates staff or agent credentials and returns a session token."
  },
  {
    service: "inventory",
    method: "POST",
    path: "/search",
    summary: "Returns matching hotel rooms or flights for the active search request."
  },
  {
    service: "booking",
    method: "POST",
    path: "/reservations",
    summary: "Persists a hotel or flight reservation record."
  },
  {
    service: "payment",
    method: "POST",
    path: "/payments",
    summary: "Captures or authorizes a payment against the reservation."
  },
  {
    service: "inventory",
    method: "POST",
    path: "/hold",
    summary: "Locks rooms or seats while the reservation completes."
  }
];

export function filterHotelOffers(city: string, rooms: number, guests: number) {
  const normalizedCity = city.trim().toLowerCase();
  const matches = demoHotelOffers.filter((offer) => {
    const cityMatch = normalizedCity ? offer.city.toLowerCase().includes(normalizedCity) : true;
    return cityMatch && offer.roomsLeft >= rooms && guests > 0;
  });

  return matches.length > 0 ? matches : demoHotelOffers;
}

export function filterFlightOffers(origin: string, destination: string, passengers: number) {
  const normalizedOrigin = origin.trim().toLowerCase();
  const normalizedDestination = destination.trim().toLowerCase();
  const matches = demoFlightOffers.filter((offer) => {
    const [offerOrigin, offerDestination] = offer.route.toLowerCase().split(" -> ");
    const originMatch = normalizedOrigin ? offerOrigin.includes(normalizedOrigin) : true;
    const destinationMatch = normalizedDestination ? offerDestination.includes(normalizedDestination) : true;
    return originMatch && destinationMatch && offer.seatsLeft >= passengers;
  });

  return matches.length > 0 ? matches : demoFlightOffers;
}

export function buildDemoSnapshot(serviceHealth: ServiceHealth[]): BookingSnapshot {
  const openRooms = demoHotelOffers.reduce((sum, offer) => sum + offer.roomsLeft, 0);
  const openSeats = demoFlightOffers.reduce((sum, offer) => sum + offer.seatsLeft, 0);
  const confirmedReservations = demoReservations.filter((reservation) => reservation.status === "Confirmed").length;
  const connectedServices = serviceHealth.filter((service) => service.status !== "offline").length;

  const metrics: MetricCard[] = [
    {
      label: "Connected services",
      value: `${connectedServices}/4`,
      detail: "Auth, booking, payment, and inventory are wired through env-driven endpoints.",
      tone: "cyan"
    },
    {
      label: "Open rooms",
      value: `${openRooms}`,
      detail: "Sample hotel inventory still has room to sell across four properties.",
      tone: "amber"
    },
    {
      label: "Open seats",
      value: `${openSeats}`,
      detail: "Flight inventory stays balanced between long-haul and short-haul routes.",
      tone: "emerald"
    },
    {
      label: "Confirmed bookings",
      value: `${confirmedReservations}`,
      detail: "Confirmed trips are already ticketed, charged, and assigned a booking reference.",
      tone: "slate"
    }
  ];

  return {
    metrics,
    serviceHealth,
    reservations: demoReservations,
    hotelOffers: demoHotelOffers,
    flightOffers: demoFlightOffers,
    alerts: demoAlerts,
    activity: demoActivity,
    workflow: workflowSteps,
    apiContract
  };
}
