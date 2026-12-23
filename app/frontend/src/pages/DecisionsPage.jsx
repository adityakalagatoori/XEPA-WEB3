import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import ChainWallet from "../chain/ChainWallet";
import { keccakText, readContract, writeContract } from "../chain/client";
import { useWallet } from "../chain/useWallet";
import { ethers } from "ethers";

export default function DecisionsPage() {
  const { wallet, error, connect } = useWallet();
  const [input, setInput] = useState("txn-batch-9");
  const [output, setOutput] = useState("score=0.93");
  const [model, setModel] = useState("sachet-v1");
  const [recent, setRecent] = useState([]);
  const [message, setMessage] = useState(null);

  async function refresh() {
    const dp = readContract("DecisionProvenance");
    const count = Number(await dp.decisionCount());
    const ids = Array.from({ length: Math.min(count, 5) }, (_, i) => count - 1 - i);
    const items = await Promise.all(ids.map(async (id) => {
      const d = await dp.getDecision(id);
      const m = await dp.models(d.modelHash);
      return { id, model: m.registered ? m.version : "unregistered", signer: d.signer, ts: Number(d.timestamp) };
    }));
    setRecent(items);
  }

  useEffect(() => { refresh().catch(() => setMessage({ ok: false, text: "Chain not reachable." })); }, []);

  async function record() {
    if (!wallet) return setMessage({ ok: false, text: "Connect a wallet first." });
    try {
      const inputHash = keccakText(input), outputHash = keccakText(output), modelHash = keccakText(model);
      const digest = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
        ["bytes32", "bytes32", "bytes32"], [inputHash, outputHash, modelHash]));
      setMessage({ ok: true, text: "Sign the decision in your wallet…" });
      const sig = await wallet.signer.signMessage(ethers.getBytes(digest));
      const tx = await writeContract("DecisionProvenance", wallet.signer).recordDecision(inputHash, outputHash, modelHash, sig);
      await tx.wait();
      setMessage({ ok: true, text: "Decision recorded on-chain." });
      await refresh();
    } catch (e) {
      setMessage({ ok: false, text: `Rejected: ${e.reason || e.shortMessage || e.message}` });
    }
  }

  return (
    <Layout title="Model decisions" subtitle="Every risk score is signed by the model that produced it, so it can be traced later.">
      <section className="card">
        <div className="card-headline">
          <div>
            <div className="section-title">Sign and record a decision</div>
            <p className="muted">Only authorized AI signer wallets can record. Other wallets are refused by the contract.</p>
          </div>
          <ChainWallet wallet={wallet} error={error} onConnect={connect} />
        </div>
        <div className="form-row">
          <label>Input <input value={input} onChange={(e) => setInput(e.target.value)} /></label>
          <label>Output <input value={output} onChange={(e) => setOutput(e.target.value)} /></label>
          <label>Model version <input value={model} onChange={(e) => setModel(e.target.value)} /></label>
          <button className="primary-button" onClick={record}>Sign and record</button>
        </div>
      </section>

      <section className="card">
        <div className="section-title">Recent decisions</div>
        <table className="chain-table">
          <thead><tr><th>#</th><th>Model</th><th>Signed by</th><th>Time (UTC)</th></tr></thead>
          <tbody>
            {recent.length ? recent.map((d) => (
              <tr key={d.id}>
                <td>{d.id}</td><td>{d.model}</td><td><code>{d.signer.slice(0, 12)}…</code></td>
                <td>{new Date(d.ts * 1000).toISOString().replace("T", " ").slice(0, 19)}</td>
              </tr>
            )) : <tr><td colSpan="4" className="muted">No decisions recorded yet.</td></tr>}
          </tbody>
        </table>
      </section>

      {message ? <div className={`verification-banner ${message.ok ? "ok" : "bad"}`}>{message.text}</div> : null}
    </Layout>
  );
}
