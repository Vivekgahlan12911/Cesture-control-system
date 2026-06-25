export type ServiceKey = "auth" | "booking" | "payment" | "inventory";

export type ServiceStatus = "online" | "degraded" | "offline" | "demo";

export type BookingKind = "hotel" | "flight";

export type PanelKey = "overview" | "hotel" | "flight" | "operations";

export interface ServiceHealth {
  key: ServiceKey;
  label: string;
  endpoint: string;
  status: ServiceStatus;
  latencyMs: number;
  note: string;
}

export interface MetricCard {
  label: string;
  value: string;
  detail: string;
  tone: "amber" | "cyan" | "emerald" | "slate";
}

export interface ReservationItem {
  id: string;
  kind: BookingKind;
  route: string;
  guest: string;
  status: "Confirmed" | "On hold" | "Awaiting payment";
  total: string;
  channel: string;
  dateRange: string;
}

export interface HotelOffer {
  id: string;
  property: string;
  city: string;
  rating: number;
  nightlyRate: number;
  roomsLeft: number;
  cancellation: string;
  perks: string[];
}

export interface FlightOffer {
  id: string;
  airline: string;
  route: string;
  depart: string;
  arrive: string;
  fare: number;
  seatsLeft: number;
  cabin: string;
  stops: string;
}

export interface AlertItem {
  label: string;
  value: string;
  detail: string;
  kind: "warning" | "critical" | "info";
}

export interface ActivityItem {
  time: string;
  title: string;
  detail: string;
}

export interface WorkflowStep {
  title: string;
  detail: string;
}

export interface ApiContractItem {
  service: ServiceKey;
  path: string;
  method: "GET" | "POST";
  summary: string;
}

export interface BookingSnapshot {
  metrics: MetricCard[];
  serviceHealth: ServiceHealth[];
  reservations: ReservationItem[];
  hotelOffers: HotelOffer[];
  flightOffers: FlightOffer[];
  alerts: AlertItem[];
  activity: ActivityItem[];
  workflow: WorkflowStep[];
  apiContract: ApiContractItem[];
}

export interface HotelSearchInput {
  city: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  rooms: number;
}

export interface FlightSearchInput {
  origin: string;
  destination: string;
  departDate: string;
  returnDate: string;
  passengers: number;
}

export interface SearchResponse<TOffer> {
  source: "live" | "demo";
  message: string;
  query: Record<string, string | number>;
  offers: TOffer[];
}

export interface ReservationRequest {
  kind: BookingKind;
  guestName: string;
  guestEmail: string;
  offerId: string;
  offerLabel: string;
  amount: number;
  notes?: string;
}

export interface ReservationResponse {
  source: "live" | "demo";
  message: string;
  confirmationId: string;
  bookingReference: string;
  paymentStatus: "captured" | "authorized" | "pending";
  inventoryStatus: "reserved" | "held";
  reservation: ReservationItem;
  steps: string[];
}

export interface AuthRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  source: "live" | "demo";
  message: string;
  role: "admin" | "agent" | "guest";
  token: string;
  userName: string;
}
