import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../state/auth";
import LiquidObject3D from "../components/visual/LiquidObject3D";
import OrganicDivider from "../components/visual/OrganicDivider";
import GlassSurface from "../components/visual/GlassSurface";

// Product storyline, in the order a case really moves through it.
const FLOW = [
  { n: "01", title: "Investigate", owner: "Analyst", text: "Trace suspicious money across accounts, wallets and channels." },
  { n: "02", title: "Review", owner: "Supervisor", text: "Approve or reject the analyst's findings before anything leaves the team." },
  { n: "03", title: "Share with banks", owner: "Supervisor", text: "Send flagged accounts to partner banks as a shared alert." },
  { n: "04", title: "Appeal", owner: "Supervisor", text: "Decide any appeal raised by the bank or the account holder." },
  { n: "05", title: "Close & file SAR", owner: "Supervisor", text: "Close the case and file the Suspicious Activity Report." },
];

const FEATURES = [
  { title: "Rule scoring engine", text: "Every transaction gets a transparent risk score with the reasons attached." },
  { title: "Crypto wallet tracking", text: "Follow funds that move from bank accounts into wallets and back out." },
  { title: "Mule network view", text: "See shared accounts and alerts across the partner network in one graph." },
  { title: "AI narrative reports", text: "Turn a flagged network into a readable case summary for the SAR." },
  { title: "Tamper-evident audit", text: "Each analyst action is hash-chained, so any edit to history is detectable." },
  { title: "On-chain anchoring", text: "Audit hashes, alerts and AI decisions are anchored on a blockchain ledger." },
];

const FAQS = [
  { q: "Who uses XEPA?", a: "Three roles: analysts investigate cases, supervisors review and share alerts, and bank officers act on flagged accounts in the Bank Portal." },
  { q: "Is the audit trail tamper-proof?", a: "Each block is hashed with the previous one, so changing any earlier record breaks the chain. The Audit page verifies it on demand." },
  { q: "What does a bank officer see?", a: "Only the accounts a supervisor has flagged for them, with the risk score, transaction history and the SAR report." },
  { q: "Does the demo need a wallet?", a: "No. The dashboard reads the contracts directly. A wallet is only needed for actions that write to the chain." },
];

export default function LoginPage() {
  const [email, setEmail]   = useState("analyst@xepa.local");
  const [error, setError]   = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  async function handleLogin(selectedEmail) {
    try {
      setLoading(true);
      setError("");
      const response = await api.login(selectedEmail);
      login(response.token, response.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="landing">

      {/* ── Top nav ── */}
      <header className="landing-nav">
        <div className="brand">XEPA</div>
        <nav className="landing-nav-links">
          <a href="#flow">Flow</a>
          <a href="#features">Features</a>
          <a href="#faq">FAQ</a>
        </nav>
      </header>

      {/* ── Hero: headline, two CTAs, sign-in card ── */}
      <section className="landing-hero">
        <div className="landing-3d">
          <LiquidObject3D />
        </div>
        <div>
          <span className="landing-eyebrow">● Anti-Money Laundering Platform</span>
          <h1 className="landing-title">
            Follow the money.<br />
            <span className="accent">Stop the mule.</span>
          </h1>
          <p className="landing-lead">
            XEPA traces illegal cash from source through forex, crypto and stock layering,
            then hands a verified case from analysts to supervisors to partner banks.
          </p>
          <div className="landing-ctas">
            <a href="#signin" className="pill-cta solid">Sign in ▶</a>
            <a href="#flow" className="pill-cta outline">See the flow</a>
          </div>
        </div>

        <GlassSurface as="div" className="signin-card" id="signin">
          <h2>Sign in to XEPA</h2>
          {/* Email field */}
          <div className="login-field">
            <label htmlFor="email">Access email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin(email)}
              placeholder="analyst@xepa.local"
            />
          </div>

          <button
            id="btn-signin"
            className="primary-button"
            onClick={() => handleLogin(email)}
            disabled={loading}
            style={{ width: "100%", fontSize: "0.95rem" }}
          >
            {loading ? "Authenticating…" : "▶ Sign In"}
          </button>

          <button className="secondary-button" onClick={() => handleLogin("supervisor@xepa.local")} disabled={loading}>
            Sign In as Supervisor
          </button>

          <button className="ghost-button" onClick={() => handleLogin("bank@xepa.local")} disabled={loading}>
            🏦 Sign In as Bank Officer
          </button>

          {error && (
            <div className="error-banner" role="alert">{error}</div>
          )}

          <div className="signin-foot">🔒 Encrypted session • Audit logged</div>
        </GlassSurface>
      </section>

      <OrganicDivider variant="a" />

      {/* ── Key stats ── */}
      <section className="landing-stats">
        <div className="landing-stat"><strong>3</strong><span>Role-based portals</span></div>
        <div className="landing-stat"><strong>5</strong><span>Workflow stages, flag to SAR</span></div>
        <div className="landing-stat"><strong>4</strong><span>On-chain contracts</span></div>
        <div className="landing-stat"><strong>1</strong><span>Shared alert network</span></div>
      </section>

      <OrganicDivider variant="b" flip />

      {/* ── Flow: how a case moves (stage strip + owner cards) ── */}
      <section className="landing-section" id="flow">
        <h2>How a case moves</h2>
        <p>Each stage has one owner and one next step. Nothing reaches a bank before a supervisor approves it.</p>
        <div className="flow-strip" aria-label="Case stages">
          {FLOW.map((step) => (
            <div className="flow-step" key={step.n}>
              <div className="flow-dot">{step.n}</div>
              <h4>{step.title}</h4>
              <span>{step.owner}</span>
            </div>
          ))}
        </div>
        <div className="feature-grid">
          {FLOW.map((step) => (
            <GlassSurface as="div" className="feature-card" key={step.n} interactive>
              <span className="feature-num">{step.n}</span>
              <h3>{step.title}</h3>
              <p><strong style={{ color: "var(--accent)" }}>{step.owner}:</strong> {step.text}</p>
            </GlassSurface>
          ))}
        </div>
      </section>

      <OrganicDivider variant="a" />

      {/* ── Features / stack ── */}
      <section className="landing-section" id="features">
        <h2>What XEPA does</h2>
        <p>Detection, investigation and evidence in one workspace, so analysts never switch tools mid-case.</p>
        <div className="feature-grid">
          {FEATURES.map((f, i) => (
            <GlassSurface as="div" className="feature-card" key={f.title} interactive>
              <span className="feature-num">{String(i + 1).padStart(2, "0")}</span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </GlassSurface>
          ))}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="landing-section" id="faq">
        <h2>Questions</h2>
        <div className="faq-list">
          {FAQS.map((item) => (
            <details className="faq-item" key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── Closing CTA band ── */}
      <section className="cta-band">
        <div>
          <h2>Ready to investigate?</h2>
          <p>Sign in with your role and pick up where the last analyst stopped.</p>
        </div>
        <div className="landing-ctas" style={{ marginTop: 0 }}>
          <a href="#signin" className="pill-cta solid">Sign in ▶</a>
          <a href="#faq" className="pill-cta outline">Read the FAQ</a>
        </div>
      </section>

      <footer className="site-footer">
        <div><strong>XEPA</strong> · Anti-Money Laundering Detection Platform</div>
        <div className="footer-tag">XEPA Integrity Network</div>
      </footer>
    </div>
  );
}
