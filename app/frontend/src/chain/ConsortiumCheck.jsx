import { useState } from "react";
import { keccakText, MULE_STATUS, readContract } from "./client";

// Bank-side check: the bank hashes its own account IDs with its private salt,
// then asks the consortium whether any partner bank has reported them. Nothing leaves the bank in plain text.
export default function ConsortiumCheck() {
  const [salt, setSalt] = useState("");
  const [ids, setIds] = useState("");
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function check() {
    setBusy(true);
    setError("");
    try {
      const mule = readContract("MuleAlertNetwork");
      const accountIds = ids.split(",").map((s) => s.trim()).filter(Boolean);
      const results = await Promise.all(accountIds.map(async (id) => {
        const hash = keccakText(`${salt}::${id}`);
        const a = await mule.accounts(hash);
        return { id, status: MULE_STATUS[Number(a.status)], count: Number(a.reportCount) };
      }));
      setRows(results);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <div className="section-title">Check your customers against the consortium</div>
      <p className="muted small">Enter your account IDs and your bank salt. Only hashes are sent to the chain.</p>
      <div className="form-row">
        <label>Account IDs (comma separated) <input value={ids} onChange={(e) => setIds(e.target.value)} placeholder="ACC-88121, ACC-10004" /></label>
        <label>Bank salt <input value={salt} onChange={(e) => setSalt(e.target.value)} /></label>
        <button className="primary-button" disabled={busy || !ids || !salt} onClick={check}>
          {busy ? "Checking…" : "Check"}
        </button>
      </div>
      {error ? <div className="verification-banner bad">{error}</div> : null}
      {rows.length ? (
        <table className="chain-table">
          <thead><tr><th>Account</th><th>Consortium status</th><th>Banks reporting</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}><td>{r.id}</td><td>{r.status}</td><td>{r.count}</td></tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
