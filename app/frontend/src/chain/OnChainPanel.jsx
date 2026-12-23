import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { chainInfo, keccakText, MULE_STATUS, readContract } from "./client";

export const DEMO_ACCOUNT = "salt-2026::ACC-88121";
export const DEMO_SCHEME = "PM-KISAN";

// Dashboard panel: reads the four contracts without a wallet.
export default function OnChainPanel() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [decisions, versions, account] = await Promise.all([
          readContract("DecisionProvenance").decisionCount(),
          readContract("SchemeRegistry").versionCount(keccakText(DEMO_SCHEME)),
          readContract("MuleAlertNetwork").accounts(keccakText(DEMO_ACCOUNT)),
        ]);
        setData({
          decisions: Number(decisions),
          versions: Number(versions),
          status: MULE_STATUS[Number(account.status)],
          reports: Number(account.reportCount),
        });
      } catch {
        setError("Chain not reachable. Start the local node, or set VITE_CHAIN_RPC_URL.");
      }
    })();
  }, []);

  return (
    <section className="card chain-card">
      <div className="card-headline">
        <div>
          <div className="section-title">On-chain integrity</div>
          <p className="muted">
            {chainInfo.network} · chain {chainInfo.chainId} · four contracts anchor audit, consortium alerts, AI decisions and schemes.
          </p>
        </div>
      </div>
      {error ? <div className="verification-banner bad">{error}</div> : null}
      {data ? (
        <div className="chain-stats">
          <div><span className="muted">AI decisions recorded</span><strong>{data.decisions}</strong></div>
          <div><span className="muted">{DEMO_SCHEME} versions</span><strong>{data.versions}</strong></div>
          <div><span className="muted">Demo account ({DEMO_ACCOUNT.split("::")[1]})</span><strong>{data.status} · {data.reports} report(s)</strong></div>
        </div>
      ) : null}
      <div className="chain-links">
        <Link className="secondary-button" to="/network">Mule network</Link>
        <Link className="secondary-button" to="/decisions">AI decisions</Link>
        <Link className="secondary-button" to="/schemes">Scheme registry</Link>
      </div>
    </section>
  );
}
