import { useEffect, useState } from "react";
import { ethers } from "ethers";
import { keccakText, readContract, writeContract } from "./client";
import ChainWallet from "./ChainWallet";
import { useWallet } from "./useWallet";

export const RISK_MODEL = "sachet-v1";

// Records a case's risk score as a signed, model-linked decision on-chain.
// The connected wallet must be an authorized AI signer; the contract refuses anyone else.
export default function CaseProvenance({ caseId, title, riskScore }) {
  const { wallet, error, connect } = useWallet();
  const [records, setRecords] = useState([]);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const input = `${caseId}:${title}`;
  const output = `risk_score=${riskScore}`;

  useEffect(() => {
    (async () => {
      try {
        const dp = readContract("DecisionProvenance");
        const count = Number(await dp.decisionCount());
        const found = [];
        for (let id = count - 1; id >= 0 && found.length < 5; id--) {
          const d = await dp.getDecision(id);
          if (d.inputHash === keccakText(input)) found.push({ id, ts: Number(d.timestamp), output: d.outputHash === keccakText(output) });
        }
        setRecords(found);
      } catch {
        setRecords([]);
      }
    })();
  }, [caseId, riskScore, input, output]);

  async function record() {
    if (!wallet) return setStatus({ ok: false, text: "Connect the AI signer wallet first." });
    setBusy(true);
    try {
      const inputHash = keccakText(input);
      const outputHash = keccakText(output);
      const modelHash = keccakText(RISK_MODEL);
      const digest = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
        ["bytes32", "bytes32", "bytes32"], [inputHash, outputHash, modelHash]));
      const sig = await wallet.signer.signMessage(ethers.getBytes(digest));
      const tx = await writeContract("DecisionProvenance", wallet.signer).recordDecision(inputHash, outputHash, modelHash, sig);
      await tx.wait();
      setStatus({ ok: true, text: "Risk score recorded on-chain." });
      setRecords((prev) => [{ id: -1, ts: Math.floor(Date.now() / 1000), output: true }, ...prev]);
    } catch (e) {
      setStatus({ ok: false, text: e.reason || e.shortMessage || e.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <div className="card-headline">
        <div>
          <div className="section-title">Model provenance</div>
          <p className="muted small">Risk score {riskScore} · model {RISK_MODEL}. Only authorized AI signers can record it.</p>
        </div>
        <ChainWallet wallet={wallet} error={error} onConnect={connect} />
      </div>
      <button className="secondary-button" disabled={busy} onClick={record}>{busy ? "Recording…" : "Record risk score on-chain"}</button>
      <div className="muted small">
        {records.length ? `${records.length} record(s) for this case on-chain.` : "No on-chain record for this case yet."}
      </div>
      {status ? <div className={`verification-banner ${status.ok ? "ok" : "bad"}`}>{status.text}</div> : null}
    </section>
  );
}
