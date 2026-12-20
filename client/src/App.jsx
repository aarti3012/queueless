import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./context/AuthContext";
import AuthPage from "./pages/AuthPage";
import CustomerDashboard from "./pages/CustomerDashboard";
import StaffDashboard from "./pages/StaffDashboard";
import Toast from "./components/Toast";
import {
  LogOutIcon,
  MoonIcon,
  SunIcon,
  TicketIcon,
} from "./components/Icons";

export default function App() {
  const { user, authLoading, logout } = useAuth();
  const [toast, setToast] = useState(null);
  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("queueless-theme") || "light";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("queueless-theme", theme);
  }, [theme]);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  if (authLoading) {
    return (
      <div className="boot-screen">
        <div className="spinner" />
        <p>Loading QueueLess...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app-shell">
        <div className="ambient-glow" aria-hidden="true" />
        <div className="auth-theme-float">
          <button
            type="button"
            className="theme-btn"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {theme === "light" ? <MoonIcon size={17} /> : <SunIcon size={17} />}
          </button>
        </div>
        <AuthPage onSuccess={(msg) => showToast(msg)} />
        <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    );
  }

  const isStaffOrAdmin = user.role === "staff" || user.role === "admin";

  return (
    <div className="app-shell">
      <div className="ambient-glow" aria-hidden="true" />

      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <TicketIcon size={19} />
            </div>
            <div>
              <div className="brand-title">
                QueueLess
                <span className={`role-badge role-${user.role}`}>
                  {user.role}
                </span>
              </div>
              <div className="brand-subtitle">
                Smart Multi-Purpose Queue Management
              </div>
            </div>
          </div>

          <div className="topbar-actions">
            <span className="user-pill">{user.name}</span>

            <button
              type="button"
              className="theme-btn"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            >
              {theme === "light" ? <MoonIcon size={17} /> : <SunIcon size={17} />}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                await logout();
                showToast("Logged out successfully.");
              }}
            >
              <LogOutIcon size={14} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {isStaffOrAdmin ? (
          <StaffDashboard user={user} showToast={showToast} />
        ) : (
          <CustomerDashboard showToast={showToast} />
        )}
      </main>

      <footer className="app-footer">
        <span>
          <strong>QueueLess</strong> · Digital Queue &amp; Token Management (MERN)
        </span>
        <span>Live polling enabled</span>
      </footer>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
