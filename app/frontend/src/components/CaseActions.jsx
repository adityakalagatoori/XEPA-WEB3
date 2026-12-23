import { useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../state/auth";

// Lists only the next moves this role may make from the current status.
export function actionsFor(status, role) {
  const moves = [];
  if (status === "Open" && role === "analyst") moves.push({ to: "Pending review", label: "Submit for review" });
  if (status === "Pending review" && role === "supervisor") {
    moves.push({ to: "Reviewed", label: "Approve and share with banks" });
    moves.push({ to: "Open", label: "Return to analyst" });
  }
  if (status === "Reviewed" && role === "supervisor") moves.push({ to: "Closed", label: "Close case" });
  return moves;
}

export default function CaseActions({ caseId, status, onChanged }) {
  const { token, user } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const moves = actionsFor(status, user?.role);

  async function move(to) {
    setBusy(true);
    setError("");
    try {
      await api.setCaseStatus(caseId, to, token);
      onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (moves.length === 0) return null;
  return (
    <section className="card case-actions">
      <div className="section-title">Next step</div>
      <div className="audit-actions">
        {moves.map((m, i) => (
          <button
            key={m.to}
            className={i === 0 ? "primary-button" : "secondary-button"}
            disabled={busy}
            onClick={() => move(m.to)}
          >
            {m.label}
          </button>
        ))}
      </div>
      {error ? <div className="verification-banner bad">{error}</div> : null}
    </section>
  );
}
