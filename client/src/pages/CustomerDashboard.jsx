import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import ConfirmModal from "../components/ConfirmModal";
import {
  AlertCircleIcon,
  ClockIcon,
  HistoryIcon,
  MapPinIcon,
  RefreshIcon,
  SearchIcon,
  TicketIcon,
  UsersIcon,
} from "../components/Icons";
import {
  ORG_CATEGORIES,
  formatDateShort,
  formatTime,
  formatWait,
  getCategoryGradient,
  getStatusLabel,
} from "../utils/format";

export default function CustomerDashboard({ showToast }) {
  const [activeTab, setActiveTab] = useState("book");
  const [organizations, setOrganizations] = useState([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(false);

  const [activeTokens, setActiveTokens] = useState([]);
  const [historyTokens, setHistoryTokens] = useState([]);
  const [loadingTokens, setLoadingTokens] = useState(true);
  const [error, setError] = useState("");

  const [bookingNotes, setBookingNotes] = useState("");
  const [bookingServiceId, setBookingServiceId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadTokens = useCallback(async () => {
    try {
      const data = await api.getMyTokens();
      setActiveTokens(data.activeTokens || []);
      setHistoryTokens(data.historyTokens || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingTokens(false);
    }
  }, []);

  const loadOrganizations = useCallback(async () => {
    try {
      const data = await api.listOrganizations({ category, search });
      setOrganizations(data.organizations || []);
    } catch (err) {
      setError(err.message);
    }
  }, [category, search]);

  const loadServices = useCallback(async (orgId) => {
    if (!orgId) return;
    setLoadingServices(true);
    try {
      const data = await api.listOrganizationServices(orgId);
      setServices(data.services || []);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingServices(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTokens();
    const timer = setInterval(loadTokens, 5000);
    return () => clearInterval(timer);
  }, [loadTokens]);

  useEffect(() => {
    const timer = setTimeout(loadOrganizations, 160);
    return () => clearTimeout(timer);
  }, [loadOrganizations]);

  useEffect(() => {
    if (selectedOrg?._id) {
      loadServices(selectedOrg._id);
    }
  }, [selectedOrg, loadServices]);

  async function handleBookToken(service) {
    if (!selectedOrg) return;
    setBookingServiceId(service._id);
    try {
      const data = await api.generateToken({
        organizationId: selectedOrg._id,
        serviceId: service._id,
        notes: bookingNotes.trim(),
      });
      setBookingNotes("");
      showToast(`Token ${data.token.tokenNumber} issued for ${service.name}!`);
      await Promise.all([loadTokens(), loadServices(selectedOrg._id), loadOrganizations()]);
      setActiveTab("active");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBookingServiceId(null);
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await api.cancelToken(cancelTarget._id);
      showToast(`Token ${cancelTarget.tokenNumber} cancelled.`);
      setCancelTarget(null);
      await Promise.all([
        loadTokens(),
        loadOrganizations(),
        selectedOrg ? loadServices(selectedOrg._id) : Promise.resolve(),
      ]);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <div className="dashboard-stack">
      <section className="hero-strip">
        <div>
          <h1 className="hero-title">Customer Queue Portal</h1>
          <p className="hero-subtitle">
            Generate a digital token, watch your live position, and arrive right on time.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            loadTokens();
            loadOrganizations();
            if (selectedOrg) loadServices(selectedOrg._id);
          }}
        >
          <RefreshIcon size={14} />
          Refresh Live
        </button>
      </section>

      {error && (
        <div className="error-banner" role="alert">
          <div className="error-left">
            <AlertCircleIcon size={16} />
            <span>{error}</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadTokens}>
            Retry
          </button>
        </div>
      )}

      {/* Active Token Banner / Quick View */}
      {activeTokens.length > 0 && (
        <section className="active-spotlight" aria-label="Active queue tokens">
          {activeTokens.map((tok) => {
            const isServing = tok.status === "serving";
            return (
              <div
                key={tok._id}
                className={`token-hero-card ${isServing ? "is-serving" : ""}`}
              >
                <div className="token-hero-left">
                  <div className="token-number-badge">
                    {isServing && <span className="pulse-ring" aria-hidden="true" />}
                    {tok.tokenNumber}
                  </div>
                  <div>
                    <div className="token-status-row">
                      <span className={`status-pill st-${tok.status}`}>
                        {isServing ? "Now Serving — Please Proceed!" : getStatusLabel(tok.status)}
                      </span>
                      <span className="token-live-chip">Live · 5s sync</span>
                    </div>
                    <h2 className="token-org">{tok.organizationId?.name}</h2>
                    <p className="token-service">
                      {tok.serviceId?.name} · Issued {formatTime(tok.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="token-metrics">
                  <div className="token-metric">
                    <span className="tm-label">Position</span>
                    <strong className="tm-value">
                      {isServing ? "NOW" : `#${tok.position || 1}`}
                    </strong>
                  </div>
                  <div className="token-metric">
                    <span className="tm-label">Ahead</span>
                    <strong className="tm-value">{tok.peopleAhead ?? 0}</strong>
                  </div>
                  <div className="token-metric">
                    <span className="tm-label">Est. Wait</span>
                    <strong className="tm-value">
                      {formatWait(tok.estimatedWaitMinutes)}
                    </strong>
                  </div>
                  {tok.nowServing && !isServing && (
                    <div className="token-metric">
                      <span className="tm-label">Serving</span>
                      <strong className="tm-value accent">{tok.nowServing}</strong>
                    </div>
                  )}
                  {tok.status === "waiting" && (
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      onClick={() => setCancelTarget(tok)}
                    >
                      Cancel Token
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Navigation Tabs */}
      <div className="seg-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "book"}
          className={`seg-tab ${activeTab === "book" ? "active" : ""}`}
          onClick={() => setActiveTab("book")}
        >
          <TicketIcon size={15} />
          Book Token
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "active"}
          className={`seg-tab ${activeTab === "active" ? "active" : ""}`}
          onClick={() => setActiveTab("active")}
        >
          <ClockIcon size={15} />
          Active Queue
          <span className="tab-badge" aria-live="polite">
            {activeTokens.length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "history"}
          className={`seg-tab ${activeTab === "history" ? "active" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          <HistoryIcon size={15} />
          Previous Tokens
          <span className="tab-badge">{historyTokens.length}</span>
        </button>
      </div>

      {activeTab === "book" && (
        <section className="book-grid">
          <div className="panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">1. Choose an Organization</h2>
                <p className="panel-sub">Select a hospital, bank, salon, or service center.</p>
              </div>
            </div>

            <div className="search-wrap mb-12">
              <SearchIcon size={15} className="search-icon" />
              <input
                className="input search-input"
                placeholder="Search organizations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search organizations"
              />
            </div>

            <div className="chip-row mb-14">
              {["All", ...ORG_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`cat-chip ${category === cat ? "active" : ""}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="org-list">
              {organizations.length === 0 ? (
                <p className="empty-inline">No matching organizations found.</p>
              ) : (
                organizations.map((org) => {
                  const isSelected = selectedOrg?._id === org._id;
                  return (
                    <button
                      key={org._id}
                      type="button"
                      className={`org-item ${isSelected ? "selected" : ""}`}
                      onClick={() => setSelectedOrg(org)}
                    >
                      <div
                        className="org-avatar"
                        style={{ background: getCategoryGradient(org.category) }}
                      >
                        {org.prefix}
                      </div>
                      <div className="org-body">
                        <div className="org-name-row">
                          <strong>{org.name}</strong>
                          <span className="org-cat-tag">{org.category}</span>
                        </div>
                        {org.address && (
                          <div className="org-addr">
                            <MapPinIcon size={12} />
                            <span>{org.address}</span>
                          </div>
                        )}
                        <div className="org-meta">
                          <span>{org.activeServicesCount} services</span>
                          <span>·</span>
                          <span className="waiting-highlight">
                            <UsersIcon size={12} /> {org.waitingNowCount} waiting
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">
                  2. {selectedOrg ? `Services at ${selectedOrg.name}` : "Choose a Service"}
                </h2>
                <p className="panel-sub">
                  {selectedOrg
                    ? "Pick a queue desk below to generate your digital token."
                    : "Select an organization on the left to view its live queues."}
                </p>
              </div>
            </div>

            {!selectedOrg ? (
              <div className="empty-box">
                <TicketIcon size={28} />
                <h3>Select an organization first</h3>
                <p>Live waiting counts and estimated service times will appear here.</p>
              </div>
            ) : loadingServices ? (
              <div className="skel-stack">
                <div className="skel skel-card" />
                <div className="skel skel-card" />
              </div>
            ) : services.length === 0 ? (
              <div className="empty-box">
                <h3>No active services</h3>
                <p>This organization does not have open queues right now.</p>
              </div>
            ) : (
              <>
                <div className="form-field mb-14">
                  <label className="label" htmlFor="booking-notes">
                    Optional Note (e.g., visit reason)
                  </label>
                  <input
                    id="booking-notes"
                    className="input"
                    placeholder="Shown to the desk staff when calling your token"
                    value={bookingNotes}
                    onChange={(e) => setBookingNotes(e.target.value)}
                    maxLength={240}
                  />
                </div>

                <div className="service-list">
                  {services.map((svc) => (
                    <div key={svc._id} className="service-card">
                      <div>
                        <div className="svc-top">
                          <span className="svc-prefix">{svc.effectivePrefix}</span>
                          <h3>{svc.name}</h3>
                        </div>
                        {svc.description && (
                          <p className="svc-desc">{svc.description}</p>
                        )}
                        <div className="svc-stats">
                          <span>
                            <UsersIcon size={13} /> <strong>{svc.waitingCount}</strong> waiting
                          </span>
                          <span>
                            <ClockIcon size={13} />{" "}
                            <strong>{formatWait(svc.estimatedWaitMinutes)}</strong> est. wait
                          </span>
                          {svc.nowServing && (
                            <span className="serving-now-chip">
                              Serving: {svc.nowServing}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={bookingServiceId === svc._id}
                        onClick={() => handleBookToken(svc)}
                      >
                        {bookingServiceId === svc._id
                          ? "Generating..."
                          : "Generate Token"}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {activeTab === "active" && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Your Active Queue Tokens</h2>
              <p className="panel-sub">Updates automatically every 5 seconds.</p>
            </div>
          </div>
          {loadingTokens ? (
            <div className="skel skel-card" />
          ) : activeTokens.length === 0 ? (
            <div className="empty-box">
              <ClockIcon size={28} />
              <h3>No active tokens right now</h3>
              <p>Book a digital token to skip physical waiting lines.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveTab("book")}
              >
                Book a Token
              </button>
            </div>
          ) : (
            <div className="history-note">
              Your active token{activeTokens.length > 1 ? "s are" : " is"} highlighted at the top of the screen with real-time position and wait estimates.
            </div>
          )}
        </section>
      )}

      {activeTab === "history" && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Previous Tokens</h2>
              <p className="panel-sub">Completed, skipped, and cancelled visits.</p>
            </div>
          </div>
          {historyTokens.length === 0 ? (
            <div className="empty-box">
              <HistoryIcon size={28} />
              <h3>No past tokens yet</h3>
              <p>Your completed and cancelled tokens will appear here.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Organization</th>
                    <th>Service</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {historyTokens.map((t) => (
                    <tr key={t._id}>
                      <td>
                        <span className="token-code">{t.tokenNumber}</span>
                      </td>
                      <td>{t.organizationId?.name || "—"}</td>
                      <td>{t.serviceId?.name || "—"}</td>
                      <td className="tabular">{formatDateShort(t.createdAt)}</td>
                      <td>
                        <span className={`status-pill st-${t.status}`}>
                          {getStatusLabel(t.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {cancelTarget && (
        <ConfirmModal
          title="Cancel Queue Token"
          message={`Cancel token ${cancelTarget.tokenNumber} for ${cancelTarget.serviceId?.name}? You will lose your current position in line.`}
          confirmLabel="Cancel Token"
          isBusy={isCancelling}
          onCancel={() => setCancelTarget(null)}
          onConfirm={handleConfirmCancel}
        />
      )}
    </div>
  );
}
