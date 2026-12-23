import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { readContract } from "../chain/client";

// Read-only view of signed risk decisions. Records are written by the risk-scoring service.
export default function DecisionsPage() {
  const [recent, setRecent] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const dp = readContract("DecisionProvenance");
        const count = Number(await dp.decisionCount());
        const ids = Array.from({ length: Math.min(count, 10) }, (_, i) => count - 1 - i);
        const items = await Promise.all(ids.map(async (id) => {
          const d = await dp.getDecision(id);
          const m = await dp.models(d.modelHash);
          return { id, model: m.registered ? m.version : "unregistered", signer: d.signer, ts: Number(d.timestamp) };
        }));
        setRecent(items);
      } catch {
        setError("Chain not reachable.");
      }
    })();
  }, []);

  return (
    <Layout title="Model decisions" subtitle="Every risk score is signed by the model that produced it, so it can be traced later.">
      <section className="card">
        <div className="section-title">How decisions are recorded</div>
        <p className="muted">The risk-scoring service signs each score and records it on-chain. Analysts record a score from the case page. This list is read-only.</p>
      </section>

      <section className="card">
        <div className="section-title">Recent decisions</div>
        {error ? <div className="verification-banner bad">{error}</div> : null}
        <table className="chain-table">
          <thead><tr><th>#</th><th>Model</th><th>Signed by</th><th>Time (UTC)</th></tr></thead>
          <tbody>
            {recent?.length ? recent.map((d) => (
              <tr key={d.id}>
                <td>{d.id}</td><td>{d.model}</td><td><code>{d.signer.slice(0, 12)}…</code></td>
                <td>{new Date(d.ts * 1000).toISOString().replace("T", " ").slice(0, 19)}</td>
              </tr>
            )) : <tr><td colSpan="4" className="muted">{error ? "Decisions could not be loaded." : recent ? "No decisions recorded yet." : "Loading from the chain…"}</td></tr>}
          </tbody>
        </table>
      </section>
    </Layout>
  );
}
