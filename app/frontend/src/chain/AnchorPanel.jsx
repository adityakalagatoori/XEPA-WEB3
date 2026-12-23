import { useEffect, useState } from "react";
import { keccakText, readContract, writeContract } from "./client";
import ChainWallet from "./ChainWallet";
import { useWallet } from "./useWallet";

// Audit page panel. Anchors the backend case chain on-chain and checks each backend block against its anchor.
export default function AnchorPanel({ caseId, blocks }) {
  const { wallet, error, connect } = useWallet();
  const [anchored, setAnchored] = useState([]);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const onchain = await readContract("AuditLedger").getBlocks(caseId);
    setAnchored(onchain);
  }

  useEffect(() => { load().catch(() => setStatus({ ok: false, text: "Chain not reachable." })); }, [caseId]);

  // Compare backend blocks against what was anchored. A backend edit shows up here, not in the chain's own links.
  function compare() {
    for (let i = 0; i < anchored.length; i++) {
      const local = blocks[i];
      if (!local) return { ok: false, text: `Backend is missing anchored block ${i}.` };
      if (keccakText(local.this_hash) !== anchored[i].eventDataHash) {
        return { ok: false, text: `Backend block ${i} does not match its on-chain anchor. Tampering detected.` };
      }
    }
    return { ok: true, text: `All ${anchored.length} anchored block(s) match the backend.` };
  }

  async function verifyOnChain() {
    const [valid, firstBad] = await readContract("AuditLedger").verify(caseId);
    if (!valid) return setStatus({ ok: false, text: `On-chain chain broken at block ${firstBad}.` });
    setStatus(compare());
  }

  async function anchor() {
    if (!wallet) return setStatus({ ok: false, text: "Connect a wallet first." });
    setBusy(true);
    try {
      const ledger = writeContract("AuditLedger", wallet.signer);
      for (let i = anchored.length; i < blocks.length; i++) {
        const b = blocks[i];
        const tx = await ledger.append(caseId, b.event_type, keccakText(b.this_hash));
        await tx.wait();
      }
      await load();
      setStatus({ ok: true, text: `Anchored ${blocks.length - anchored.length} new block(s).` });
    } catch (e) {
      setStatus({ ok: false, text: e.reason || e.shortMessage || e.message });
    } finally {
      setBusy(false);
    }
  }

  const pending = Math.max(0, blocks.length - anchored.length);

  return (
    <section className="card">
      <div className="card-headline">
        <div>
          <div className="section-title">On-chain anchor</div>
          <p className="muted">{anchored.length} block(s) anchored · {pending} waiting to be anchored</p>
        </div>
        <ChainWallet wallet={wallet} error={error} onConnect={connect} />
      </div>
      <div className="audit-actions">
        <button className="primary-button" disabled={busy || pending === 0} onClick={anchor}>
          {busy ? "Anchoring…" : "Anchor on-chain"}
        </button>
        <button className="secondary-button" onClick={verifyOnChain} disabled={anchored.length === 0}>
          Verify on-chain
        </button>
      </div>
      {status ? <div className={`verification-banner ${status.ok ? "ok" : "bad"}`}>{status.text}</div> : null}
    </section>
  );
}
