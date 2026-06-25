import { BookingDashboard } from "./components/booking-dashboard";

import { getDashboardSnapshot } from "@/lib/service-adapter";

export const dynamic = "force-dynamic";

export default async function Home() {
  const snapshot = await getDashboardSnapshot();

  return (
    <main className="page-shell">
      <div className="ambient ambient-left" />
      <div className="ambient ambient-right" />

      <section className="hero">
        <div className="eyebrow">Hotel + flight booking management system</div>
        <h1 className="hero-title">Operate stays, seats, and settlements from one command center.</h1>
        <p className="hero-copy">
          VoyageDesk connects authentication, booking, payment, and inventory services into a single management
          interface. Run it in demo mode or point the dashboard at your live service repos through environment
          variables.
        </p>

        <div className="hero-actions">
          <a className="button" href="#desk">
            Open booking desk
          </a>
          <a className="button secondary" href="#connectors">
            Review service mesh
          </a>
        </div>

        <div className="stat-grid" aria-label="Booking summary">
          {snapshot.metrics.map((metric) => (
            <article className={`stat-card tone-${metric.tone}`} key={metric.label}>
              <p className="metric-label">{metric.label}</p>
              <strong className="metric-value">{metric.value}</strong>
              <p className="metric-detail">{metric.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" id="connectors">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Service mesh</p>
            <h2 className="section-title">Auth, booking, payment, and inventory are wired together</h2>
          </div>
          <p className="section-copy">
            Each card reflects a live health probe when the corresponding service URL is configured. Without env
            variables, the dashboard stays usable in demo mode and keeps the contract visible.
          </p>
        </div>

        <div className="service-grid">
          {snapshot.serviceHealth.map((service) => (
            <article className="service-card" key={service.key}>
              <div className="panel-head">
                <div>
                  <p className="offer-kind">{service.key}</p>
                  <h3>{service.label}</h3>
                </div>
                <span className={`status-chip status-${service.status}`}>{service.status}</span>
              </div>
              <p className="mono service-endpoint">{service.endpoint}</p>
              <p className="service-note">{service.note}</p>
              <div className="service-foot">
                <span>{service.latencyMs ? `${service.latencyMs} ms` : "Demo"}</span>
                <span className="muted">Health endpoint</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section" id="desk">
        <BookingDashboard snapshot={snapshot} />
      </section>

      <section className="section" id="workflow">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Orchestration</p>
            <h2 className="section-title">The reservation pipeline from login to inventory release</h2>
          </div>
          <p className="section-copy">
            The same flow can be shared by separate service repos or collapsed into one deployment. The dashboard
            expects conventional routes, but the contract is easy to adjust in the service adapter.
          </p>
        </div>

        <div className="workflow-grid">
          {snapshot.workflow.map((step, index) => (
            <article className="workflow-card" key={step.title}>
              <span className="workflow-index">0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </article>
          ))}
        </div>

        <div className="contract-grid">
          {snapshot.apiContract.map((item) => (
            <article className="contract-card" key={`${item.service}-${item.path}`}>
              <div className="panel-head">
                <div>
                  <p className="offer-kind">{item.service}</p>
                  <h3>
                    {item.method} {item.path}
                  </h3>
                </div>
              </div>
              <p>{item.summary}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer">
        Configure the four service URLs in <span className="mono">.env.local</span> or{" "}
        <span className="mono">.env.example</span> to switch this project from demo mode to live booking
        orchestration.
      </footer>
    </main>
  );
}
