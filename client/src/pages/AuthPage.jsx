import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  AlertCircleIcon,
  BuildingIcon,
  ClockIcon,
  TicketIcon,
} from "../components/Icons";

const DEMO_ACCOUNTS = [
  { label: "Customer", email: "customer@queueless.demo", role: "Book & track tokens" },
  { label: "Staff Desk", email: "staff@queueless.demo", role: "City Hospital queue" },
  { label: "Admin", email: "admin@queueless.demo", role: "Full orgs & stats" },
];

export default function AuthPage({ onSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user =
        mode === "login"
          ? await login(email.trim(), password)
          : await register(name.trim(), email.trim(), password);
      onSuccess?.(`Welcome${user?.name ? `, ${user.name}` : ""}!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail) {
    setMode("login");
    setEmail(demoEmail);
    setPassword("demo1234");
    setError("");
  }

  return (
    <main className="auth-layout">
      <section className="auth-hero">
        <div className="brand auth-brand">
          <div className="brand-mark lg">
            <TicketIcon size={22} />
          </div>
          <div>
            <div className="brand-title">QueueLess</div>
            <div className="brand-subtitle">Smart Multi-Purpose Queue System</div>
          </div>
        </div>

        <h1 className="auth-headline">
          Skip physical lines.
          <br />
          Track every turn in real time.
        </h1>
        <p className="auth-desc">
          Issue digital queue tokens across hospitals, banks, salons, and
          service centers. Customers monitor their live position while staff
          orchestrate queues effortlessly.
        </p>

        <div className="auth-features">
          <div className="auth-feature">
            <span className="feat-icon">
              <TicketIcon size={17} />
            </span>
            <div>
              <strong>Collision-Free Tokens</strong>
              <span>Atomic daily sequences like H001, B002, S001</span>
            </div>
          </div>
          <div className="auth-feature">
            <span className="feat-icon">
              <ClockIcon size={17} />
            </span>
            <div>
              <strong>Live Position &amp; Wait Time</strong>
              <span>Auto-updates from Waiting to Serving to Completed</span>
            </div>
          </div>
          <div className="auth-feature">
            <span className="feat-icon">
              <BuildingIcon size={17} />
            </span>
            <div>
              <strong>Multi-Organization Admin</strong>
              <span>Manage orgs, services, staff counters &amp; daily stats</span>
            </div>
          </div>
        </div>
      </section>

      <section className="auth-card-wrap">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`auth-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`auth-tab ${mode === "register" ? "active" : ""}`}
              onClick={() => {
                setMode("register");
                setError("");
              }}
            >
              Create Account
            </button>
          </div>

          <div className="auth-card-head">
            <h2>{mode === "login" ? "Welcome back" : "Create customer account"}</h2>
            <p>
              {mode === "login"
                ? "Sign in to book tokens or manage live queues."
                : "Register in seconds to start generating digital tokens."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === "register" && (
              <div className="form-field">
                <label className="label" htmlFor="auth-name">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  className="input"
                  placeholder="e.g., Aarti Yadav"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                />
              </div>
            )}

            <div className="form-field">
              <label className="label" htmlFor="auth-email">
                Email Address
              </label>
              <input
                id="auth-email"
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                className="input"
                type="password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={mode === "register" ? 6 : 1}
              />
            </div>

            {error && (
              <div className="form-error-box" role="alert">
                <AlertCircleIcon size={16} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-block btn-glow"
              disabled={submitting}
            >
              {submitting
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </form>

          <div className="demo-panel">
            <div className="demo-title">Quick Demo Accounts (Password: demo1234)</div>
            <div className="demo-grid">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  className="demo-btn"
                  onClick={() => fillDemo(acc.email)}
                >
                  <strong>{acc.label}</strong>
                  <span>{acc.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
