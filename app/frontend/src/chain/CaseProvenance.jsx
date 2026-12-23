import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../state/auth";
import { keccakText, readContract } from "./client";

export const RISK_MODEL = "sachet-v1";

// Shows the case's on-chain risk records. The risk-scoring service signs and submits them,
// so analysts never need a wallet or a signing key.
export default function CaseProvenance({ caseId, title, riskScore, onRecorded }) {
  const { token } = useAuth();
  const [records, setRecords] = useState([]);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const input = `${caseId}:${title}`;
  const output = `risk_score=${riskScore}`;

  async function loadRecords() {
    try {
      const dp = readContract("DecisionProvenance");
      const count = Number(await dp.decisionCount());
      const found = [];
      for (let id = count - 1; id >= 0 && found.length < 5; id--) {
        const d = await dp.getDecision(id);
        if (d.inputHash === keccakText(input)) {
          found.push({ id, ts: Number(d.timestamp), matchesScore: d.outputHash === keccakText(output) });
        }
      }
      setRecords(found);
    } catch {
      setRecords([]);
    }
  }

  useEffect(() => { loadRecords(); }, [caseId, riskScore, title]);

  async function record() {
    setBusy(true);
    setStatus(null);
    try {
      const result = await api.recordProvenance(caseId, token);
      setStatus({ ok: true, text: `Recorded on-chain (decision #${result.decision_id}).` });
      await loadRecords();
      onRecorded?.();
    } catch (e) {
      setStatus({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <div className="card-headline">
        <div>
          <div className="section-title">Model provenance</div>
          <p className="muted small">Risk score {riskScore} · model {RISK_MODEL}. The risk-scoring service signs each record.</p>
        </div>
      </div>
      <button className="secondary-button" disabled={busy} onClick={record}>
        {busy ? "Recording…" : "Record risk score on-chain"}
      </button>
      <div className="muted small">
        {records.length
          ? records.map((r) => (
              <div key={r.id}>Decision #{r.id} · {new Date(r.ts * 1000).toISOString().replace("T", " ").slice(0, 19)} UTC · {r.matchesScore ? "score matches" : "score differs"}</div>
            ))
          : "No on-chain record for this case yet."}
      </div>
      {status ? <div className={`verification-banner ${status.ok ? "ok" : "bad"}`}>{status.text}</div> : null}
    </section>
  );
}
