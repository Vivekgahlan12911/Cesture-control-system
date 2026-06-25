"use client";

import { useState, type FormEvent } from "react";

import { formatMoney } from "@/lib/booking-data";
import type {
  ActivityItem,
  AuthResponse,
  BookingSnapshot,
  FlightOffer,
  FlightSearchInput,
  HotelOffer,
  HotelSearchInput,
  PanelKey,
  ReservationResponse,
  SearchResponse,
  ServiceHealth
} from "@/lib/booking-types";

function tokenize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function formatTimestamp() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function countNights(checkIn: string, checkOut: string) {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diff = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  return Number.isFinite(diff) && diff > 0 ? diff : 1;
}

function renderServiceSummary(services: ServiceHealth[]) {
  const liveCount = services.filter((service) => service.status === "online").length;
  const demoCount = services.filter((service) => service.status === "demo").length;
  return `${liveCount} live, ${demoCount} demo`;
}

export function BookingDashboard({ snapshot }: { snapshot: BookingSnapshot }) {
  const firstHotel = snapshot.hotelOffers[0];
  const firstFlight = snapshot.flightOffers[0];

  const [activePanel, setActivePanel] = useState<PanelKey>("overview");
  const [serviceHealth, setServiceHealth] = useState<ServiceHealth[]>(snapshot.serviceHealth);
  const [activityLog, setActivityLog] = useState<ActivityItem[]>(snapshot.activity);
  const [hotelResults, setHotelResults] = useState<HotelOffer[]>(snapshot.hotelOffers);
  const [flightResults, setFlightResults] = useState<FlightOffer[]>(snapshot.flightOffers);
  const [hotelMessage, setHotelMessage] = useState("Demo hotel inventory loaded from the local catalog.");
  const [flightMessage, setFlightMessage] = useState("Demo flight inventory loaded from the local catalog.");
  const [statusMessage, setStatusMessage] = useState(
    snapshot.serviceHealth.every((service) => service.status === "demo")
      ? "Demo mode is active. Set the four service URLs to connect live endpoints."
      : "Live service connectors detected."
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [reservationResult, setReservationResult] = useState<ReservationResponse | null>(null);
  const [loginResult, setLoginResult] = useState<AuthResponse | null>(null);
  const [guestName, setGuestName] = useState(snapshot.reservations[0]?.guest ?? "Aarav Mehta");
  const [guestEmail, setGuestEmail] = useState("guest@skystay.com");
  const [authForm, setAuthForm] = useState({
    email: "agent@skystay.com",
    password: "demo-pass"
  });
  const [hotelSearch, setHotelSearch] = useState<HotelSearchInput>({
    city: firstHotel?.city ?? "Goa",
    checkIn: "2026-07-12",
    checkOut: "2026-07-15",
    guests: 2,
    rooms: 1
  });
  const [flightSearch, setFlightSearch] = useState<FlightSearchInput>({
    origin: firstFlight?.route.split(" -> ")[0] ?? "Delhi",
    destination: firstFlight?.route.split(" -> ")[1] ?? "Dubai",
    departDate: "2026-07-20",
    returnDate: "2026-07-27",
    passengers: 2
  });

  async function withBusyState(label: string, action: () => Promise<void>) {
    setBusyAction(label);
    try {
      await action();
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusyAction(null);
    }
  }

  function logActivity(title: string, detail: string) {
    setActivityLog((current) => [{ time: formatTimestamp(), title, detail }, ...current].slice(0, 6));
  }

  async function refreshHealth() {
    await withBusyState("Refreshing service health", async () => {
      const response = await fetch("/api/system/health", {
        cache: "no-store"
      });

      const payload = (await response.json().catch(() => null)) as
        | { checkedAt?: string; services?: ServiceHealth[]; message?: string }
        | null;

      if (!response.ok || !payload?.services) {
        throw new Error(payload?.message ?? "Unable to refresh service health.");
      }

      setServiceHealth(payload.services);
      setStatusMessage(
        `Service health refreshed at ${
          payload.checkedAt ? new Date(payload.checkedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "now"
        }.`
      );
      logActivity("Health check completed", "The dashboard re-pinged the auth, booking, payment, and inventory services.");
    });
  }

  async function submitHotelSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    await withBusyState("Searching hotels", async () => {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          kind: "hotel",
          ...hotelSearch
        })
      });

      const payload = (await response.json().catch(() => null)) as SearchResponse<HotelOffer> | null;
      if (!response.ok || !payload) {
        throw new Error("Hotel search failed.");
      }

      setHotelResults(payload.offers);
      setHotelMessage(payload.message);
      setActivePanel("hotel");
      setStatusMessage(payload.message);
      logActivity("Hotel search refreshed", `${hotelSearch.city} returned ${payload.offers.length} room options.`);
    });
  }

  async function submitFlightSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    await withBusyState("Searching flights", async () => {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          kind: "flight",
          ...flightSearch
        })
      });

      const payload = (await response.json().catch(() => null)) as SearchResponse<FlightOffer> | null;
      if (!response.ok || !payload) {
        throw new Error("Flight search failed.");
      }

      setFlightResults(payload.offers);
      setFlightMessage(payload.message);
      setActivePanel("flight");
      setStatusMessage(payload.message);
      logActivity("Flight search refreshed", `${flightSearch.origin} -> ${flightSearch.destination} returned ${payload.offers.length} flight options.`);
    });
  }

  async function reserveHotel(offer: HotelOffer) {
    await withBusyState(`Reserving ${offer.property}`, async () => {
      const nights = countNights(hotelSearch.checkIn, hotelSearch.checkOut);
      const total = offer.nightlyRate * nights * hotelSearch.rooms;
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          kind: "hotel",
          guestName,
          guestEmail,
          offerId: offer.id,
          offerLabel: `${offer.property}, ${offer.city}`,
          amount: total,
          notes: `Check-in ${hotelSearch.checkIn}, check-out ${hotelSearch.checkOut}, ${hotelSearch.rooms} room(s).`
        })
      });

      const payload = (await response.json().catch(() => null)) as ReservationResponse | null;
      if (!response.ok || !payload) {
        throw new Error("Hotel reservation could not be completed.");
      }

      setReservationResult(payload);
      setStatusMessage(payload.message);
      setActivePanel("operations");
      logActivity("Hotel reserved", `${offer.property} produced booking reference ${payload.bookingReference}.`);
    });
  }

  async function reserveFlight(offer: FlightOffer) {
    await withBusyState(`Booking ${offer.airline}`, async () => {
      const total = offer.fare * flightSearch.passengers;
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          kind: "flight",
          guestName,
          guestEmail,
          offerId: offer.id,
          offerLabel: `${offer.airline} ${offer.route}`,
          amount: total,
          notes: `Departure ${flightSearch.departDate}, return ${flightSearch.returnDate}, ${flightSearch.passengers} passenger(s).`
        })
      });

      const payload = (await response.json().catch(() => null)) as ReservationResponse | null;
      if (!response.ok || !payload) {
        throw new Error("Flight booking could not be completed.");
      }

      setReservationResult(payload);
      setStatusMessage(payload.message);
      setActivePanel("operations");
      logActivity("Flight booked", `${offer.airline} itinerary produced booking reference ${payload.bookingReference}.`);
    });
  }

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    await withBusyState("Signing in", async () => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(authForm)
      });

      const payload = (await response.json().catch(() => null)) as AuthResponse | null;
      if (!response.ok || !payload) {
        throw new Error("Login failed.");
      }

      setLoginResult(payload);
      setStatusMessage(payload.message);
      setActivePanel("operations");
      logActivity("Agent authenticated", `${payload.userName} signed in as ${payload.role}.`);
    });
  }

  return (
    <section className="desk-shell">
      <div className="section-heading">
        <div>
          <p className="section-kicker">Operations desk</p>
          <h2 className="section-title">Search, reserve, and settle in one flow</h2>
        </div>
        <p className="section-copy">
          Toggle between hotel and flight work, log an agent into the auth service, and capture reservations that
          chain together booking, payment, and inventory calls.
        </p>
      </div>

      <div className="status-banner" aria-live="polite">
        <strong>{statusMessage}</strong>
        <span className="muted">
          {busyAction ? `${busyAction}...` : `Service summary: ${renderServiceSummary(serviceHealth)}`}
        </span>
      </div>

      <div className="tabs" role="tablist" aria-label="Booking dashboard tabs">
        {[
          ["overview", "Overview"],
          ["hotel", "Hotel Desk"],
          ["flight", "Flight Desk"],
          ["operations", "Operations"]
        ].map(([key, label]) => (
          <button
            key={key}
            className={`tab ${activePanel === key ? "active" : ""}`}
            onClick={() => setActivePanel(key as PanelKey)}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>

      {activePanel === "overview" ? (
        <div className="overview-grid">
          <div className="metric-grid">
            {snapshot.metrics.map((metric) => (
              <article className={`metric-card tone-${metric.tone}`} key={metric.label}>
                <p className="metric-label">{metric.label}</p>
                <strong className="metric-value">{metric.value}</strong>
                <p className="metric-detail">{metric.detail}</p>
              </article>
            ))}
          </div>

          <div className="content-grid">
            <article className="panel">
              <div className="panel-head">
                <h3>Reservation board</h3>
                <span className="muted">{snapshot.reservations.length} active records</span>
              </div>
              <div className="table-shell">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Guest</th>
                      <th>Route</th>
                      <th>Status</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.reservations.map((reservation) => (
                      <tr key={reservation.id}>
                        <td className="mono">{reservation.id}</td>
                        <td>
                          <strong>{reservation.guest}</strong>
                          <div className="muted">{reservation.channel}</div>
                        </td>
                        <td>
                          <strong>{reservation.route}</strong>
                          <div className="muted">{reservation.dateRange}</div>
                        </td>
                        <td>
                          <span className={`status-chip reservation-${tokenize(reservation.status)}`}>
                            {reservation.status}
                          </span>
                        </td>
                        <td className="mono">{reservation.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="panel stack">
              <div className="panel-head">
                <h3>Alerts</h3>
                <span className="muted">{snapshot.alerts.length} items</span>
              </div>
              <div className="alerts-grid">
                {snapshot.alerts.map((alert) => (
                  <div className={`alert-card alert-${alert.kind}`} key={alert.label}>
                    <div className="alert-top">
                      <strong>{alert.label}</strong>
                      <span className="mono">{alert.value}</span>
                    </div>
                    <p>{alert.detail}</p>
                  </div>
                ))}
              </div>

              <div className="panel-head">
                <h3>Activity feed</h3>
                <span className="muted">Latest actions</span>
              </div>
              <div className="activity-list">
                {activityLog.map((item) => (
                  <article className="activity-item" key={`${item.time}-${item.title}`}>
                    <span className="activity-time mono">{item.time}</span>
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.detail}</p>
                    </div>
                  </article>
                ))}
              </div>
            </article>
          </div>
        </div>
      ) : null}

      {activePanel === "hotel" ? (
        <div className="desk-grid">
          <article className="panel">
            <div className="panel-head">
              <h3>Hotel search</h3>
              <span className="muted">Inventory source: {hotelMessage}</span>
            </div>
            <form className="form-grid" onSubmit={submitHotelSearch}>
              <label className="field">
                <span>City</span>
                <input
                  className="input"
                  value={hotelSearch.city}
                  onChange={(event) => setHotelSearch((current) => ({ ...current, city: event.target.value }))}
                  placeholder="Goa"
                />
              </label>
              <label className="field">
                <span>Check-in</span>
                <input
                  className="input"
                  type="date"
                  value={hotelSearch.checkIn}
                  onChange={(event) => setHotelSearch((current) => ({ ...current, checkIn: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>Check-out</span>
                <input
                  className="input"
                  type="date"
                  value={hotelSearch.checkOut}
                  onChange={(event) => setHotelSearch((current) => ({ ...current, checkOut: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>Guests</span>
                <input
                  className="input"
                  type="number"
                  min={1}
                  value={hotelSearch.guests}
                  onChange={(event) =>
                    setHotelSearch((current) => ({ ...current, guests: Number(event.target.value) || 1 }))
                  }
                />
              </label>
              <label className="field">
                <span>Rooms</span>
                <input
                  className="input"
                  type="number"
                  min={1}
                  value={hotelSearch.rooms}
                  onChange={(event) =>
                    setHotelSearch((current) => ({ ...current, rooms: Number(event.target.value) || 1 }))
                  }
                />
              </label>
              <div className="toolbar">
                <p className="muted">{hotelMessage}</p>
                <button className="button" type="submit" disabled={Boolean(busyAction)}>
                  Search hotels
                </button>
              </div>
            </form>
          </article>

          <article className="panel">
            <div className="panel-head">
              <h3>Available rooms</h3>
              <span className="muted">{hotelResults.length} options</span>
            </div>
            <div className="offer-grid">
              {hotelResults.map((offer) => (
                <article className="offer-card" key={offer.id}>
                  <div className="offer-head">
                    <div>
                      <p className="offer-kind">Hotel</p>
                      <h4>{offer.property}</h4>
                      <p className="muted">{offer.city}</p>
                    </div>
                    <strong className="offer-price">{formatMoney(offer.nightlyRate)}</strong>
                  </div>
                  <div className="offer-meta">
                    <span>{offer.rating.toFixed(1)} rating</span>
                    <span>{offer.roomsLeft} rooms left</span>
                  </div>
                  <p className="offer-copy">{offer.cancellation}</p>
                  <ul className="pill-list">
                    {offer.perks.map((perk) => (
                      <li className="pill" key={perk}>
                        {perk}
                      </li>
                    ))}
                  </ul>
                  <div className="offer-footer">
                    <span className="muted">Per night</span>
                    <button className="button secondary" type="button" onClick={() => reserveHotel(offer)}>
                      Reserve room
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </article>
        </div>
      ) : null}

      {activePanel === "flight" ? (
        <div className="desk-grid">
          <article className="panel">
            <div className="panel-head">
              <h3>Flight search</h3>
              <span className="muted">Inventory source: {flightMessage}</span>
            </div>
            <form className="form-grid" onSubmit={submitFlightSearch}>
              <label className="field">
                <span>Origin</span>
                <input
                  className="input"
                  value={flightSearch.origin}
                  onChange={(event) => setFlightSearch((current) => ({ ...current, origin: event.target.value }))}
                  placeholder="Delhi"
                />
              </label>
              <label className="field">
                <span>Destination</span>
                <input
                  className="input"
                  value={flightSearch.destination}
                  onChange={(event) => setFlightSearch((current) => ({ ...current, destination: event.target.value }))}
                  placeholder="Dubai"
                />
              </label>
              <label className="field">
                <span>Depart</span>
                <input
                  className="input"
                  type="date"
                  value={flightSearch.departDate}
                  onChange={(event) => setFlightSearch((current) => ({ ...current, departDate: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>Return</span>
                <input
                  className="input"
                  type="date"
                  value={flightSearch.returnDate}
                  onChange={(event) => setFlightSearch((current) => ({ ...current, returnDate: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>Passengers</span>
                <input
                  className="input"
                  type="number"
                  min={1}
                  value={flightSearch.passengers}
                  onChange={(event) =>
                    setFlightSearch((current) => ({ ...current, passengers: Number(event.target.value) || 1 }))
                  }
                />
              </label>
              <div className="toolbar">
                <p className="muted">{flightMessage}</p>
                <button className="button" type="submit" disabled={Boolean(busyAction)}>
                  Search flights
                </button>
              </div>
            </form>
          </article>

          <article className="panel">
            <div className="panel-head">
              <h3>Available flights</h3>
              <span className="muted">{flightResults.length} options</span>
            </div>
            <div className="offer-grid">
              {flightResults.map((offer) => (
                <article className="offer-card" key={offer.id}>
                  <div className="offer-head">
                    <div>
                      <p className="offer-kind">Flight</p>
                      <h4>{offer.airline}</h4>
                      <p className="muted">{offer.route}</p>
                    </div>
                    <strong className="offer-price">{formatMoney(offer.fare)}</strong>
                  </div>
                  <div className="offer-meta">
                    <span>
                      {offer.depart} - {offer.arrive}
                    </span>
                    <span>{offer.seatsLeft} seats left</span>
                    <span>{offer.stops}</span>
                  </div>
                  <p className="offer-copy">{offer.cabin}</p>
                  <div className="offer-footer">
                    <span className="muted">Per passenger</span>
                    <button className="button secondary" type="button" onClick={() => reserveFlight(offer)}>
                      Book seat
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </article>
        </div>
      ) : null}

      {activePanel === "operations" ? (
        <div className="operations-grid">
          <article className="panel">
            <div className="panel-head">
              <h3>Traveler profile</h3>
              <span className="muted">Used for reservation capture</span>
            </div>
            <div className="form-grid">
              <label className="field">
                <span>Guest name</span>
                <input className="input" value={guestName} onChange={(event) => setGuestName(event.target.value)} />
              </label>
              <label className="field">
                <span>Guest email</span>
                <input
                  className="input"
                  type="email"
                  value={guestEmail}
                  onChange={(event) => setGuestEmail(event.target.value)}
                />
              </label>
            </div>

            <div className="panel-head" style={{ marginTop: 16 }}>
              <h3>Latest reservation</h3>
              <span className="muted">
                {reservationResult ? reservationResult.source.toUpperCase() : "No booking yet"}
              </span>
            </div>

            {reservationResult ? (
              <div className="result-card">
                <div className="result-grid">
                  <div>
                    <span className="result-label">Confirmation</span>
                    <strong className="mono">{reservationResult.confirmationId}</strong>
                  </div>
                  <div>
                    <span className="result-label">Booking ref</span>
                    <strong className="mono">{reservationResult.bookingReference}</strong>
                  </div>
                  <div>
                    <span className="result-label">Payment</span>
                    <strong>{reservationResult.paymentStatus}</strong>
                  </div>
                  <div>
                    <span className="result-label">Inventory</span>
                    <strong>{reservationResult.inventoryStatus}</strong>
                  </div>
                </div>
                <p>{reservationResult.message}</p>
                <ul className="activity-inline">
                  {reservationResult.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="muted">Reserve a hotel room or flight seat to see the booking pipeline result here.</p>
            )}
          </article>

          <article className="panel stack">
            <div className="panel-head">
              <h3>Agent login</h3>
              <span className="muted">Auth service validation</span>
            </div>
            <form className="form-grid" onSubmit={submitLogin}>
              <label className="field">
                <span>Email</span>
                <input
                  className="input"
                  type="email"
                  value={authForm.email}
                  onChange={(event) => setAuthForm((current) => ({ ...current, email: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>Password</span>
                <input
                  className="input"
                  type="password"
                  value={authForm.password}
                  onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))}
                />
              </label>
              <div className="toolbar">
                <p className="muted">Authentication is forwarded to the auth service when its URL is set.</p>
                <button className="button" type="submit" disabled={Boolean(busyAction)}>
                  Sign in
                </button>
              </div>
            </form>

            {loginResult ? (
              <div className="result-card">
                <div className="result-grid">
                  <div>
                    <span className="result-label">User</span>
                    <strong>{loginResult.userName}</strong>
                  </div>
                  <div>
                    <span className="result-label">Role</span>
                    <strong>{loginResult.role}</strong>
                  </div>
                  <div>
                    <span className="result-label">Token</span>
                    <strong className="mono">{loginResult.token}</strong>
                  </div>
                  <div>
                    <span className="result-label">Mode</span>
                    <strong>{loginResult.source}</strong>
                  </div>
                </div>
                <p>{loginResult.message}</p>
              </div>
            ) : null}

            <div className="panel-head">
              <h3>Service health</h3>
              <button className="button secondary" type="button" onClick={refreshHealth} disabled={Boolean(busyAction)}>
                Refresh status
              </button>
            </div>

            <div className="health-grid">
              {serviceHealth.map((service) => (
                <article className="health-card" key={service.key}>
                  <div className="health-top">
                    <strong>{service.label}</strong>
                    <span className={`status-chip status-${tokenize(service.status)}`}>{service.status}</span>
                  </div>
                  <p className="mono">{service.endpoint}</p>
                  <div className="health-bottom">
                    <span>{service.latencyMs ? `${service.latencyMs} ms` : "—"}</span>
                    <span className="muted">{service.note}</span>
                  </div>
                </article>
              ))}
            </div>
          </article>
        </div>
      ) : null}
    </section>
  );
}
