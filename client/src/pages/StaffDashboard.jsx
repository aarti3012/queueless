import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import ConfirmModal from "../components/ConfirmModal";
import OrgModal from "../components/OrgModal";
import ServiceModal from "../components/ServiceModal";
import {
  AlertCircleIcon,
  BarChartIcon,
  BuildingIcon,
  CheckIcon,
  ClockIcon,
  LayersIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  RefreshIcon,
  SkipForwardIcon,
  TicketIcon,
  TrashIcon,
  UsersIcon,
} from "../components/Icons";
import {
  formatTime,
  getCategoryGradient,
  getStatusLabel,
  getTodayKey,
} from "../utils/format";

export default function StaffDashboard({ user, showToast }) {
  const isAdmin = user?.role === "admin";

  const [tab, setTab] = useState("queue");
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrgId, setSelectedOrgId] = useState(user?.organizationId || "");
  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState("All");
  const [queueDate, setQueueDate] = useState(getTodayKey());

  const [queue, setQueue] = useState({
    waiting: [],
    serving: [],
    completed: [],
    skipped: [],
    cancelled: [],
  });
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [callingNext, setCallingNext] = useState(false);

  const [orgModal, setOrgModal] = useState(null);
  const [serviceModal, setServiceModal] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadOrganizations = useCallback(async () => {
    try {
      const data = await api.listOrganizations({ includeInactive: true });
      const list = data.organizations || [];
      setOrganizations(list);
      if (!selectedOrgId && list.length > 0) {
        setSelectedOrgId(user?.organizationId || list[0]._id);
      }
    } catch (err) {
      setError(err.message);
    }
  }, [selectedOrgId, user?.organizationId]);

  const loadServices = useCallback(async (orgId) => {
    if (!orgId) {
      setServices([]);
      return;
    }
    try {
      const data = await api.listOrganizationServices(orgId, {
        includeInactive: true,
      });
      setServices(data.services || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const loadQueueAndStats = useCallback(async () => {
    if (!selectedOrgId) return;
    try {
      const [qData, sData] = await Promise.all([
        api.getQueue({
          organizationId: selectedOrgId,
          serviceId: selectedServiceId,
          date: queueDate,
        }),
        api.getDailyStats({
          organizationId: selectedOrgId,
          date: queueDate,
        }),
      ]);
      setQueue(qData);
      setStats(sData.stats);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [selectedOrgId, selectedServiceId, queueDate]);

  useEffect(() => {
    loadOrganizations();
  }, [loadOrganizations]);

  useEffect(() => {
    if (selectedOrgId) {
      loadServices(selectedOrgId);
      setSelectedServiceId("All");
    }
  }, [selectedOrgId, loadServices]);

  useEffect(() => {
    loadQueueAndStats();
    const timer = setInterval(loadQueueAndStats, 6000);
    return () => clearInterval(timer);
  }, [loadQueueAndStats]);

  async function handleCallNext() {
    const targetServiceId =
      selectedServiceId !== "All"
        ? selectedServiceId
        : queue.waiting[0]?.serviceId?._id || services[0]?._id;

    if (!targetServiceId) {
      showToast("No waiting queue service selected.", "error");
      return;
    }

    setCallingNext(true);
    try {
      const data = await api.callNextToken({
        organizationId: selectedOrgId,
        serviceId: targetServiceId,
      });
      showToast(`Now serving ${data.token.tokenNumber}!`);
      await Promise.all([loadQueueAndStats(), loadServices(selectedOrgId)]);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setCallingNext(false);
    }
  }

  async function handleStatusAction(tokenId, nextStatus) {
    try {
      const data = await api.updateTokenStatus(tokenId, nextStatus);
      showToast(`Token ${data.token.tokenNumber} marked ${getStatusLabel(nextStatus)}.`);
      await Promise.all([loadQueueAndStats(), loadServices(selectedOrgId)]);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function handleSaveOrg(payload) {
    if (orgModal?.org) {
      await api.updateOrganization(orgModal.org._id, payload);
      showToast(`Updated ${payload.name}.`);
    } else {
      await api.createOrganization(payload);
      showToast(`Created ${payload.name}.`);
    }
    setOrgModal(null);
    await loadOrganizations();
  }

  async function handleSaveService(payload) {
    if (serviceModal?.service) {
      await api.updateService(serviceModal.service._id, payload);
      showToast(`Updated ${payload.name}.`);
    } else {
      await api.createService(payload);
      showToast(`Added ${payload.name}.`);
    }
    setServiceModal(null);
    await Promise.all([loadServices(selectedOrgId), loadOrganizations()]);
  }

  async function handleConfirmDelete() {
    if (!deleteConfirm) return;
    setIsDeleting(true);
    try {
      if (deleteConfirm.type === "org") {
        await api.deleteOrganization(deleteConfirm.item._id);
        showToast(`Deleted ${deleteConfirm.item.name}.`);
        setSelectedOrgId("");
        await loadOrganizations();
      } else {
        await api.deleteService(deleteConfirm.item._id);
        showToast(`Deleted ${deleteConfirm.item.name}.`);
        await Promise.all([loadServices(selectedOrgId), loadOrganizations()]);
      }
      setDeleteConfirm(null);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsDeleting(false);
    }
  }

  const currentOrg = organizations.find((o) => o._id === selectedOrgId);

  return (
    <div className="dashboard-stack">
      <section className="hero-strip">
        <div>
          <h1 className="hero-title">
            {isAdmin ? "Admin & Queue Control Center" : "Staff Queue Desk"}
          </h1>
          <p className="hero-subtitle">
            {currentOrg
              ? `Managing ${currentOrg.name} (${currentOrg.category})`
              : "Call next tokens, monitor live waits, and review daily analytics."}
          </p>
        </div>
        <div className="hero-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadQueueAndStats}
          >
            <RefreshIcon size={14} />
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-primary btn-glow"
            onClick={handleCallNext}
            disabled={callingNext || queue.waiting.length === 0}
          >
            <PlayIcon size={14} />
            {callingNext ? "Calling..." : "Call Next Token"}
          </button>
        </div>
      </section>

      {error && (
        <div className="error-banner" role="alert">
          <div className="error-left">
            <AlertCircleIcon size={16} />
            <span>{error}</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadQueueAndStats}>
            Retry
          </button>
        </div>
      )}

      {/* Daily KPI Strip */}
      <section className="stats-grid" aria-label="Daily queue statistics">
        <div className="stat-card stat-teal">
          <div className="stat-top">
            <span className="stat-label">Total Issued</span>
            <span className="stat-icon icon-teal"><TicketIcon size={16} /></span>
          </div>
          <div className="stat-value">{stats?.total || 0}</div>
          <div className="stat-hint">{queueDate}</div>
        </div>
        <div className="stat-card stat-amber">
          <div className="stat-top">
            <span className="stat-label">Waiting</span>
            <span className="stat-icon icon-amber"><UsersIcon size={16} /></span>
          </div>
          <div className="stat-value accent-warning">{stats?.waiting || 0}</div>
          <div className="stat-hint">In line right now</div>
        </div>
        <div className="stat-card stat-blue">
          <div className="stat-top">
            <span className="stat-label">Serving</span>
            <span className="stat-icon icon-blue"><PlayIcon size={14} /></span>
          </div>
          <div className="stat-value accent-primary">{stats?.serving || 0}</div>
          <div className="stat-hint">Active at counter</div>
        </div>
        <div className="stat-card stat-green">
          <div className="stat-top">
            <span className="stat-label">Completed</span>
            <span className="stat-icon icon-green"><CheckIcon size={16} /></span>
          </div>
          <div className="stat-value accent-success">{stats?.completed || 0}</div>
          <div className="stat-hint">{stats?.completionRate || 0}% completion</div>
        </div>
        <div className="stat-card stat-purple">
          <div className="stat-top">
            <span className="stat-label">Avg Wait</span>
            <span className="stat-icon icon-purple"><ClockIcon size={16} /></span>
          </div>
          <div className="stat-value">{stats?.avgWaitMinutes || 0}m</div>
          <div className="stat-hint">
            {stats?.skipped || 0} skipped · {stats?.cancelled || 0} cancelled
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="seg-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "queue"}
          className={`seg-tab ${tab === "queue" ? "active" : ""}`}
          onClick={() => setTab("queue")}
        >
          <LayersIcon size={15} />
          Live Queue
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "stats"}
          className={`seg-tab ${tab === "stats" ? "active" : ""}`}
          onClick={() => setTab("stats")}
        >
          <BarChartIcon size={15} />
          Daily Analytics
        </button>
        {isAdmin && (
          <>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "orgs"}
              className={`seg-tab ${tab === "orgs" ? "active" : ""}`}
              onClick={() => setTab("orgs")}
            >
              <BuildingIcon size={15} />
              Organizations
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "services"}
              className={`seg-tab ${tab === "services" ? "active" : ""}`}
              onClick={() => setTab("services")}
            >
              <TicketIcon size={15} />
              Services
            </button>
          </>
        )}
      </div>

      {/* Filters bar shared across Queue & Stats */}
      {(tab === "queue" || tab === "stats" || tab === "services") && (
        <div className="control-bar">
          <div className="control-group">
            <label className="label-inline" htmlFor="sel-org">
              Organization
            </label>
            <select
              id="sel-org"
              className="select"
              value={selectedOrgId}
              disabled={!isAdmin && Boolean(user?.organizationId)}
              onChange={(e) => setSelectedOrgId(e.target.value)}
            >
              {organizations.map((org) => (
                <option key={org._id} value={org._id}>
                  {org.name} {!org.isActive ? "(Inactive)" : ""}
                </option>
              ))}
            </select>
          </div>

          {tab === "queue" && (
            <div className="control-group">
              <label className="label-inline" htmlFor="sel-svc">
                Service
              </label>
              <select
                id="sel-svc"
                className="select"
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
              >
                <option value="All">All Services</option>
                {services.map((svc) => (
                  <option key={svc._id} value={svc._id}>
                    {svc.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(tab === "queue" || tab === "stats") && (
            <div className="control-group">
              <label className="label-inline" htmlFor="sel-date">
                Date
              </label>
              <input
                id="sel-date"
                className="input"
                type="date"
                value={queueDate}
                onChange={(e) => setQueueDate(e.target.value)}
              />
            </div>
          )}
        </div>
      )}

      {tab === "queue" && (
        <div className="queue-grid">
          {/* Now Serving */}
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Now Serving ({queue.serving.length})</h2>
            </div>
            {queue.serving.length === 0 ? (
              <div className="empty-box compact">
                <p>No token currently at the counter. Click <strong>Call Next Token</strong> to begin.</p>
              </div>
            ) : (
              <div className="queue-list">
                {queue.serving.map((tok) => (
                  <div key={tok._id} className="queue-card serving">
                    <div className="qc-left">
                      <span className="token-code big">{tok.tokenNumber}</span>
                      <div>
                        <strong>{tok.userId?.name || "Customer"}</strong>
                        <div className="qc-meta">
                          {tok.serviceId?.name} · Called {formatTime(tok.calledAt)}
                        </div>
                      </div>
                    </div>
                    <div className="qc-actions">
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        onClick={() => handleStatusAction(tok._id, "completed")}
                      >
                        <CheckIcon size={14} /> Complete
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleStatusAction(tok._id, "skipped")}
                      >
                        <SkipForwardIcon size={14} /> Skip
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Waiting Queue */}
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Waiting Line ({queue.waiting.length})</h2>
            </div>
            {queue.waiting.length === 0 ? (
              <div className="empty-box compact">
                <p>All caught up! No customers waiting in line.</p>
              </div>
            ) : (
              <div className="queue-list">
                {queue.waiting.map((tok, idx) => (
                  <div key={tok._id} className="queue-card">
                    <div className="qc-left">
                      <span className="pos-pill">#{idx + 1}</span>
                      <span className="token-code">{tok.tokenNumber}</span>
                      <div>
                        <strong>{tok.userId?.name || "Customer"}</strong>
                        <div className="qc-meta">
                          {tok.serviceId?.name} · Joined {formatTime(tok.createdAt)}
                        </div>
                        {tok.notes && <div className="qc-note">{tok.notes}</div>}
                      </div>
                    </div>
                    <div className="qc-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleStatusAction(tok._id, "serving")}
                      >
                        Serve
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleStatusAction(tok._id, "skipped")}
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Completed & Skipped Log */}
          <section className="panel full-span">
            <div className="panel-head">
              <h2 className="panel-title">
                Processed Today ({queue.completed.length + queue.skipped.length + queue.cancelled.length})
              </h2>
            </div>
            {queue.completed.length + queue.skipped.length + queue.cancelled.length === 0 ? (
              <p className="empty-inline">No completed or skipped tokens yet for {queueDate}.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Customer</th>
                      <th>Service</th>
                      <th>Issued</th>
                      <th>Status</th>
                      <th className="th-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...queue.completed, ...queue.skipped, ...queue.cancelled].map((t) => (
                      <tr key={t._id}>
                        <td><span className="token-code">{t.tokenNumber}</span></td>
                        <td>{t.userId?.name || "Customer"}</td>
                        <td>{t.serviceId?.name || "—"}</td>
                        <td className="tabular">{formatTime(t.createdAt)}</td>
                        <td>
                          <span className={`status-pill st-${t.status}`}>
                            {getStatusLabel(t.status)}
                          </span>
                        </td>
                        <td className="td-right">
                          {t.status === "skipped" ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleStatusAction(t._id, "waiting")}
                            >
                              Re-queue
                            </button>
                          ) : (
                            <span className="muted-sm">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "stats" && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Service Breakdown ({queueDate})</h2>
              <p className="panel-sub">MongoDB-aggregated queue performance per desk.</p>
            </div>
          </div>
          {!stats?.byService?.length ? (
            <p className="empty-inline">No tokens issued for this organization on {queueDate}.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Total</th>
                    <th>Waiting</th>
                    <th>Serving</th>
                    <th>Completed</th>
                    <th>Skipped</th>
                    <th>Cancelled</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.byService.map((row) => (
                    <tr key={row.serviceId}>
                      <td><strong>{row.serviceName}</strong></td>
                      <td className="tabular">{row.total}</td>
                      <td className="tabular">{row.waiting}</td>
                      <td className="tabular">{row.serving}</td>
                      <td className="tabular">{row.completed}</td>
                      <td className="tabular">{row.skipped}</td>
                      <td className="tabular">{row.cancelled}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "orgs" && isAdmin && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Manage Organizations</h2>
              <p className="panel-sub">Add hospitals, banks, salons, and service centers.</p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setOrgModal({ mode: "create" })}
            >
              <PlusIcon size={14} /> Add Organization
            </button>
          </div>
          <div className="admin-grid">
            {organizations.map((org) => (
              <div key={org._id} className="admin-card">
                <div className="admin-card-top">
                  <div
                    className="org-avatar"
                    style={{ background: getCategoryGradient(org.category) }}
                  >
                    {org.prefix}
                  </div>
                  <div>
                    <strong>{org.name}</strong>
                    <div className="qc-meta">
                      {org.category} · {org.activeServicesCount} services
                    </div>
                  </div>
                </div>
                <div className="admin-card-foot">
                  <span className={`status-pill ${org.isActive ? "st-completed" : "st-cancelled"}`}>
                    {org.isActive ? "Active" : "Inactive"}
                  </span>
                  <div className="qc-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setOrgModal({ org })}
                      aria-label={`Edit ${org.name}`}
                    >
                      <PencilIcon size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      onClick={() => setDeleteConfirm({ type: "org", item: org })}
                      aria-label={`Delete ${org.name}`}
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "services" && isAdmin && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">
                Services {currentOrg ? `— ${currentOrg.name}` : ""}
              </h2>
              <p className="panel-sub">Configure token prefixes and estimated durations.</p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!selectedOrgId}
              onClick={() => setServiceModal({ mode: "create" })}
            >
              <PlusIcon size={14} /> Add Service
            </button>
          </div>
          {services.length === 0 ? (
            <p className="empty-inline">No services added for this organization yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Prefix</th>
                    <th>Service Name</th>
                    <th>Avg Duration</th>
                    <th>Waiting Now</th>
                    <th>Status</th>
                    <th className="th-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((svc) => (
                    <tr key={svc._id}>
                      <td><span className="token-code">{svc.effectivePrefix}</span></td>
                      <td><strong>{svc.name}</strong></td>
                      <td className="tabular">{svc.avgDurationMinutes} min</td>
                      <td className="tabular">{svc.waitingCount}</td>
                      <td>
                        <span className={`status-pill ${svc.isActive ? "st-completed" : "st-cancelled"}`}>
                          {svc.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="td-right">
                        <div className="qc-actions right">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => setServiceModal({ service: svc })}
                            aria-label={`Edit ${svc.name}`}
                          >
                            <PencilIcon size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            onClick={() => setDeleteConfirm({ type: "service", item: svc })}
                            aria-label={`Delete ${svc.name}`}
                          >
                            <TrashIcon size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {orgModal && (
        <OrgModal
          initialOrg={orgModal.org}
          onClose={() => setOrgModal(null)}
          onSave={handleSaveOrg}
        />
      )}

      {serviceModal && (
        <ServiceModal
          organizations={organizations}
          defaultOrgId={selectedOrgId}
          initialService={serviceModal.service}
          onClose={() => setServiceModal(null)}
          onSave={handleSaveService}
        />
      )}

      {deleteConfirm && (
        <ConfirmModal
          title={
            deleteConfirm.type === "org"
              ? "Delete Organization"
              : "Delete Service"
          }
          message={`Permanently delete "${deleteConfirm.item.name}"?${
            deleteConfirm.type === "org"
              ? " All services under this organization will also be removed."
              : ""
          }`}
          confirmLabel="Delete"
          isBusy={isDeleting}
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
