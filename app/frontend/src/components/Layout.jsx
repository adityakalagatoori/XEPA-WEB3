import { NavLink, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { useAuth } from "../state/auth";

// Each role sees only the screens for its own work.
const NAV_BY_ROLE = {
  analyst: [{ to: "/dashboard", label: "My cases" }],
  supervisor: [
    { to: "/dashboard", label: "Review queue" },
    { to: "/network", label: "Shared alerts" },
    { to: "/decisions", label: "Model decisions" },
    { to: "/schemes", label: "Scheme rules" },
  ],
  bank_user: [
    { to: "/bank", label: "Bank Portal" },
    { to: "/network", label: "Shared alerts" },
  ],
};

export default function Layout({ title, subtitle, children }) {
  const navigate = useNavigate();
  const { logout, user } = useAuth();

  return (
    <div className="shell">
      {/* Atmospheric background (CSS only) */}

      {/* Top navigation bar */}
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark">
            <span className="brand-mark-core" />
          </div>
          <div>
            <div className="brand">XEPA</div>
            <div className="brand-subtitle">AML Detection Platform</div>
          </div>
        </div>

        {/* Global search */}
        <div className="topbar-search">
          <input
            aria-label="Search cases, accounts, wallets"
            placeholder="Search cases, accounts, wallets…"
          />
        </div>

        <div className="topbar-actions">
          <span className="session-chip">Live Monitoring</span>
          {/* Alert icon */}
          <button className="alert-chip" title="Active alerts">
            🔔 3
          </button>
          <span className="pill">{user?.role || "public"}</span>
          <button
            className="ghost-button"
            onClick={() => { logout(); navigate("/"); }}
          >
            {user ? "Logout" : "Sign in"}
          </button>
        </div>
      </header>

      <nav className="app-nav">
        {(NAV_BY_ROLE[user?.role] || []).map((item) => (
          <NavLink key={item.to} to={item.to}>{item.label}</NavLink>
        ))}
      </nav>

      {/* Main content */}
      <motion.main
        className="page"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="page-heading">
          <h1>{title}</h1>
          <p className="page-kicker">{subtitle}</p>
        </div>
        {children}
      </motion.main>

      <footer className="site-footer app-footer">
        <div><strong>XEPA</strong> · AML Detection Platform</div>
        <div className="footer-tag">XEPA Integrity Network</div>
      </footer>
    </div>
  );
}
