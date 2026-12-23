import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import ChainWallet from "../chain/ChainWallet";
import { keccakText, MULE_STATUS, readContract, readEvents, writeContract } from "../chain/client";
import { useWallet } from "../chain/useWallet";
import { DEMO_ACCOUNT } from "../chain/OnChainPanel";
import { ethers } from "ethers";

// Lists every account the consortium has reported, from on-chain events. Only salted hashes are shown.
async function loadSharedAlerts() {
  const mule = readContract("MuleAlertNetwork");
  const logs = await readEvents(mule, mule.filters.AccountReported());
  const hashes = [...new Set(logs.map((l) => l.args.accountHash))];
  return Promise.all(hashes.map(async (h) => {
    const a = await mule.accounts(h);
    return { hash: h, status: MULE_STATUS[Number(a.status)], count: Number(a.reportCount) };
  }));
}

export default function NetworkPage() {
  const { wallet, error, connect } = useWallet();
  const [accountId, setAccountId] = useState("ACC-88125");
  const [salt, setSalt] = useState("salt-2026");
  const [evidence, setEvidence] = useState("Fan-in of 40 transfers within 6 hours");
  const [model, setModel] = useState("sachet-v1");
  const [stakeAmt, setStakeAmt] = useState("0.05");
  const [state, setState] = useState(null);
  const [reports, setReports] = useState([]);
  const [message, setMessage] = useState(null);
  const [myStake, setMyStake] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [alertsNote, setAlertsNote] = useState("Loading shared alerts…");
  const [isMember, setIsMember] = useState(false);

  const accountHash = keccakText(`${salt}::${accountId.trim()}`);

  async function refresh() {
    const mule = readContract("MuleAlertNetwork");
    const acc = await mule.accounts(accountHash);
    setState({ status: MULE_STATUS[Number(acc.status)], count: Number(acc.reportCount) });
    setReports(await mule.reportsFor(accountHash));
    if (wallet) {
      setMyStake(ethers.formatEther(await mule.stakeOf(wallet.account)));
      setIsMember(await mule.isMember(wallet.account));
    }
  }

  useEffect(() => { refresh().catch(() => setMessage({ ok: false, text: "Chain not reachable." })); }, [accountHash, wallet]);
  useEffect(() => { 
    loadSharedAlerts()
      .then((rows) => { setAlerts(rows); setAlertsNote("No alerts shared yet."); })
      .catch(() => setAlertsNote("Could not read shared alerts from the chain."));
  }, []);

  async function send(label, fn) {
    if (!wallet) return setMessage({ ok: false, text: "Connect a wallet first." });
    try {
      setMessage({ ok: true, text: `${label}: waiting for wallet…` });
      const tx = await fn(writeContract("MuleAlertNetwork", wallet.signer));
      await tx.wait();
      setMessage({ ok: true, text: `${label}: confirmed.` });
      await refresh();
    } catch (e) {
      setMessage({ ok: false, text: `${label} failed: ${e.reason || e.shortMessage || e.message}` });
    }
  }

  const statusClass = state?.status === "Confirmed" ? "bad" : state?.status === "Flagged" || state?.status === "Appealed" ? "warn" : "ok";

  return (
    <Layout title="Shared alerts" subtitle="Accounts flagged by partner banks. An account is confirmed once two banks flag it.">
      <section className="card">
        <div className="section-title">All shared alerts</div>
        <p className="muted small">Account IDs are private. Each row is a salted hash reported by one or more banks.</p>
        <table className="chain-table">
          <thead><tr><th>Account hash</th><th>Status</th><th>Banks reporting</th></tr></thead>
          <tbody>
            {alerts.length ? alerts.map((a) => (
              <tr key={a.hash}>
                <td><code>{a.hash.slice(0, 18)}…</code></td>
                <td>{a.status}</td>
                <td>{a.count}</td>
              </tr>
            )) : <tr><td colSpan="3" className="muted">{alertsNote}</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="card">
        <div className="card-headline">
          <div>
            <div className="section-title">Account</div>
            <p className="muted">Only the salted hash goes on-chain. The account ID and salt stay with the reporting bank.</p>
          </div>
          <ChainWallet wallet={wallet} error={error} onConnect={connect} />
        </div>
        <div className="form-row">
          <label>Account ID <input value={accountId} onChange={(e) => setAccountId(e.target.value)} /></label>
          <label>Bank salt <input value={salt} onChange={(e) => setSalt(e.target.value)} /></label>
          <div className="muted small">Hash: <code>{accountHash.slice(0, 18)}…</code> · {DEMO_ACCOUNT.includes(accountId) ? "seeded demo account" : "fresh account"}</div>
        </div>
        {state ? <div className={`badge-line ${statusClass}`}>{state.status} · {state.count} report(s)</div> : null}
        <div className="muted small">
          {reports.length
            ? reports.map((r, i) => <div key={i}>Bank <code>{r.bank.slice(0, 10)}…</code> · evidence <code>{r.evidenceHash.slice(0, 12)}…</code> · model <code>{r.modelHash.slice(0, 12)}…</code></div>)
            : "No reports yet."}
        </div>
      </section>

      <section className="card">
        <div className="section-title">Member bank actions</div>
        <div className="form-row">
          <label>Evidence summary <input value={evidence} onChange={(e) => setEvidence(e.target.value)} /></label>
          <label>Model version <input value={model} onChange={(e) => setModel(e.target.value)} /></label>
          <button className="primary-button" onClick={() => send("Report account", (c) => c.reportAccount(accountHash, keccakText(evidence), keccakText(model)))}>Report</button>
        </div>
        <div className="form-row">
          <label>Stake (ETH) <input value={stakeAmt} onChange={(e) => setStakeAmt(e.target.value)} /></label>
          <button className="secondary-button" onClick={() => send("Stake", (c) => c.stake({ value: ethers.parseEther(stakeAmt) }))}>Stake</button>
          <span className="muted small">Your stake: {myStake ?? "-"} ETH</span>
        </div>
      </section>

      <section className="card">
        <div className="section-title">Appeals and governance</div>
        <p className="muted">A customer files an appeal. Governance upholds the flag, or rejects it and slashes the banks that reported it.</p>
        <div className="audit-actions">
          <button className="secondary-button" disabled={!isMember} title={isMember ? "" : "Only member banks can file appeals"} onClick={() => send("File appeal", (c) => c.fileAppeal(accountHash))}>File appeal</button>
          <button className="secondary-button" onClick={() => send("Uphold flag", (c) => c.resolveAppeal(accountHash, true))}>Governance: uphold</button>
          <button className="danger-button" onClick={() => send("Reject and slash", (c) => c.resolveAppeal(accountHash, false))}>Governance: reject and slash</button>
        </div>
      </section>

      {message ? <div className={`verification-banner ${message.ok ? "ok" : "bad"}`}>{message.text}</div> : null}
    </Layout>
  );
}
