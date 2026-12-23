import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import ChainWallet from "../chain/ChainWallet";
import { keccakText, readContract, writeContract } from "../chain/client";
import { useWallet } from "../chain/useWallet";
import { ethers } from "ethers";

export default function SchemesPage({ publicMode = false }) {
  const { wallet, error, connect } = useWallet();
  const [scheme, setScheme] = useState("PM-KISAN");
  const [clause, setClause] = useState("income < 3L; land <= 2 ha");
  const [source, setSource] = useState("gazette-2027.pdf");
  const [profile, setProfile] = useState("annual income 2.5L, land 1.2 ha");
  const [eligible, setEligible] = useState("true");
  const [checkVersion, setCheckVersion] = useState("1");
  const [scam, setScam] = useState("Apply now for PM-KISAN at bit.ly/x");
  const [latest, setLatest] = useState(null);
  const [claimResult, setClaimResult] = useState(null);
  const [message, setMessage] = useState(null);

  const schemeId = keccakText(scheme.trim());

  async function refresh() {
    try {
      const [v, ver] = await readContract("SchemeRegistry").latestVersion(schemeId);
      setLatest({ version: Number(v), clauseHash: ver.clauseHash });
    } catch {
      setLatest(null);
    }
  }

  useEffect(() => { refresh(); }, [scheme]);

  async function publish() {
    if (!wallet) return setMessage({ ok: false, text: "Connect a wallet first." });
    try {
      const tx = await writeContract("SchemeRegistry", wallet.signer).publishVersion(schemeId, keccakText(clause), keccakText(source));
      await tx.wait();
      setMessage({ ok: true, text: "New clause version published. Earlier versions remain on-chain." });
      await refresh();
    } catch (e) {
      setMessage({ ok: false, text: e.reason || e.shortMessage || e.message });
    }
  }

  // Checks the claim against the clause version the applicant chose, not just the latest one.
  async function verify() {
    try {
      const registry = readContract("SchemeRegistry");
      const v = Number(checkVersion);
      const past = await registry.versionOf(schemeId, v);
      const criteria = keccakText(profile);
      const result = eligible === "true";
      const claim = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
        ["bytes32", "uint256", "bytes32", "bytes32", "bool"], [schemeId, v, past.clauseHash, criteria, result]));
      const ok = await registry.verifyClaim(schemeId, v, criteria, result, claim);
      setClaimResult({ ok, text: ok ? `Claim verifies against version ${v}.` : `Claim does not match version ${v}.` });
    } catch (e) {
      setClaimResult({ ok: false, text: e.reason || e.shortMessage || e.message });
    }
  }

  async function flag() {
    if (!wallet) return setMessage({ ok: false, text: "Connect a wallet first." });
    try {
      const tx = await writeContract("SchemeRegistry", wallet.signer).flagScamMessage(keccakText(scam), schemeId);
      await tx.wait();
      setMessage({ ok: true, text: "Scam message flagged on-chain." });
    } catch (e) {
      setMessage({ ok: false, text: e.reason || e.shortMessage || e.message });
    }
  }

  return (
    <Layout
      title={publicMode ? "Check your scheme eligibility" : "Scheme rules"}
      subtitle={publicMode
        ? "See whether you meet a scheme's current rules. No login needed."
        : "Eligibility rules for each scheme. Every version is kept, so past answers can always be checked."}
    >
      <section className="card">
        <div className="card-headline">
          <div>
            <div className="section-title">Scheme</div>
            <p className="muted">Clauses are stored as hashes tied to the official source. Old versions never disappear.</p>
          </div>
          <ChainWallet wallet={wallet} error={error} onConnect={connect} />
        </div>
        <div className="form-row">
          <label>Scheme <input value={scheme} onChange={(e) => setScheme(e.target.value)} /></label>
          <div className="muted small">{latest ? `Latest: v${latest.version} · clause ${latest.clauseHash.slice(0, 12)}…` : "No versions published."}</div>
        </div>
      </section>

      {!publicMode && <section className="card">
        <div className="section-title">Publish a clause version (authority)</div>
        <div className="form-row">
          <label>Clause <input value={clause} onChange={(e) => setClause(e.target.value)} /></label>
          <label>Source document <input value={source} onChange={(e) => setSource(e.target.value)} /></label>
          <button className="primary-button" onClick={publish}>Publish</button>
        </div>
      </section>}

      <section className="card">
        <div className="section-title">Check an eligibility claim</div>
        <p className="muted">The applicant's profile is hashed and never sent in plain text.</p>
        <div className="form-row">
          <label>Applicant profile <input value={profile} onChange={(e) => setProfile(e.target.value)} /></label>
          <label>Result
            <select value={eligible} onChange={(e) => setEligible(e.target.value)}>
              <option value="true">Eligible</option>
              <option value="false">Not eligible</option>
            </select>
          </label>
          <label>Clause version <input value={checkVersion} onChange={(e) => setCheckVersion(e.target.value)} /></label>
          <button className="secondary-button" onClick={verify}>Verify claim</button>
        </div>
        {claimResult ? <div className={`verification-banner ${claimResult.ok ? "ok" : "bad"}`}>{claimResult.text}</div> : null}
      </section>

      <section className="card">
        <div className="section-title">{publicMode ? "Check a suspicious message" : "Flag a scam message (authority)"}</div>
        <div className="form-row">
          <label>Message text <input value={scam} onChange={(e) => setScam(e.target.value)} /></label>
          {!publicMode && <button className="danger-button" onClick={flag}>Flag as scam</button>}
        </div>
      </section>

      {message ? <div className={`verification-banner ${message.ok ? "ok" : "bad"}`}>{message.text}</div> : null}
    </Layout>
  );
}
