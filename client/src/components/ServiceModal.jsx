import { useEffect, useState } from "react";
import { AlertCircleIcon, XIcon } from "./Icons";

export default function ServiceModal({
  organizations,
  defaultOrgId,
  initialService,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(initialService);
  const [organizationId, setOrganizationId] = useState(
    initialService?.organizationId || defaultOrgId || organizations[0]?._id || ""
  );
  const [name, setName] = useState(initialService?.name || "");
  const [prefix, setPrefix] = useState(initialService?.prefix || "");
  const [avgDurationMinutes, setAvgDurationMinutes] = useState(
    initialService?.avgDurationMinutes || 10
  );
  const [description, setDescription] = useState(initialService?.description || "");
  const [isActive, setIsActive] = useState(initialService?.isActive ?? true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!organizationId) {
      setError("Please select an organization.");
      return;
    }
    if (name.trim().length < 2) {
      setError("Service name must be at least 2 characters.");
      return;
    }
    const cleanPrefix = prefix.trim().toUpperCase();
    if (cleanPrefix && !/^[A-Z0-9]{1,4}$/.test(cleanPrefix)) {
      setError("Prefix must be 1–4 letters or numbers.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        organizationId,
        name: name.trim(),
        prefix: cleanPrefix,
        avgDurationMinutes: Number(avgDurationMinutes) || 10,
        description: description.trim(),
        isActive,
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3 className="modal-title">
              {isEditing ? "Edit Service" : "Add Service"}
            </h3>
            <p className="modal-subtitle">
              Add a dedicated queue counter and estimated service duration.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <XIcon size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-field full">
                <label className="label" htmlFor="svc-org">
                  Organization *
                </label>
                <select
                  id="svc-org"
                  className="select"
                  value={organizationId}
                  onChange={(e) => setOrganizationId(e.target.value)}
                >
                  {organizations.map((org) => (
                    <option key={org._id} value={org._id}>
                      {org.name} ({org.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field full">
                <label className="label" htmlFor="svc-name">
                  Service Name *
                </label>
                <input
                  id="svc-name"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., General Consultation"
                  maxLength={100}
                  autoFocus
                />
              </div>

              <div className="form-field">
                <label className="label" htmlFor="svc-prefix">
                  Prefix Override (optional)
                </label>
                <input
                  id="svc-prefix"
                  className="input"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                  placeholder="e.g., HL"
                  maxLength={4}
                />
              </div>

              <div className="form-field">
                <label className="label" htmlFor="svc-duration">
                  Avg Duration (minutes)
                </label>
                <input
                  id="svc-duration"
                  className="input"
                  type="number"
                  min={1}
                  max={240}
                  value={avgDurationMinutes}
                  onChange={(e) => setAvgDurationMinutes(e.target.value)}
                />
              </div>

              <div className="form-field full">
                <label className="label" htmlFor="svc-desc">
                  Description
                </label>
                <textarea
                  id="svc-desc"
                  className="textarea"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={240}
                />
              </div>

              <div className="form-field full">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Active (customers can generate tokens for this service)</span>
                </label>
              </div>

              {error && (
                <div className="form-field full">
                  <div className="form-error-box" role="alert">
                    <AlertCircleIcon size={16} />
                    <span>{error}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Add Service"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
