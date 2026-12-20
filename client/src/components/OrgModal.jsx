import { useEffect, useState } from "react";
import { ORG_CATEGORIES } from "../utils/format";
import { AlertCircleIcon, XIcon } from "./Icons";

export default function OrgModal({ initialOrg, onClose, onSave }) {
  const isEditing = Boolean(initialOrg);
  const [name, setName] = useState(initialOrg?.name || "");
  const [category, setCategory] = useState(initialOrg?.category || "Hospital");
  const [prefix, setPrefix] = useState(initialOrg?.prefix || "");
  const [address, setAddress] = useState(initialOrg?.address || "");
  const [description, setDescription] = useState(initialOrg?.description || "");
  const [isActive, setIsActive] = useState(initialOrg?.isActive ?? true);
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
    const cleanPrefix = prefix.trim().toUpperCase();
    if (name.trim().length < 2) {
      setError("Organization name must be at least 2 characters.");
      return;
    }
    if (!/^[A-Z0-9]{1,4}$/.test(cleanPrefix)) {
      setError("Token prefix must be 1–4 letters or numbers (e.g., H, B, SC).");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        category,
        prefix: cleanPrefix,
        address: address.trim(),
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
              {isEditing ? "Edit Organization" : "Add Organization"}
            </h3>
            <p className="modal-subtitle">
              Configure a hospital, bank, salon, or service center queue.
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
                <label className="label" htmlFor="org-name">
                  Organization Name *
                </label>
                <input
                  id="org-name"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., City Hospital"
                  maxLength={100}
                  autoFocus
                />
              </div>

              <div className="form-field">
                <label className="label" htmlFor="org-cat">
                  Category
                </label>
                <select
                  id="org-cat"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {ORG_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="label" htmlFor="org-prefix">
                  Default Token Prefix *
                </label>
                <input
                  id="org-prefix"
                  className="input"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                  placeholder="e.g., H, B, S"
                  maxLength={4}
                />
              </div>

              <div className="form-field full">
                <label className="label" htmlFor="org-addr">
                  Address
                </label>
                <input
                  id="org-addr"
                  className="input"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, area, city"
                  maxLength={180}
                />
              </div>

              <div className="form-field full">
                <label className="label" htmlFor="org-desc">
                  Description
                </label>
                <textarea
                  id="org-desc"
                  className="textarea"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={300}
                />
              </div>

              <div className="form-field full">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Active (visible for customer token booking)</span>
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
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Organization"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
