// End-to-end check of the same calls the web UI makes. Run against a local node after deploy + seed.
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");
const { ethers } = hre;
const assert = require("assert");

async function main() {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "web", "deployments.json")));
  const [gov, bankA, bankB, bankC, aiSigner, outsider] = await ethers.getSigners();
  const c = (n, s) => new ethers.Contract(d.addresses[n], require(`../artifacts/contracts/${n}.sol/${n}.json`).abi, s);
  const k = (s) => ethers.keccak256(ethers.toUtf8Bytes(s));
  const coder = ethers.AbiCoder.defaultAbiCoder();

  // Audit ledger: append then verify
  const ledger = await c("AuditLedger", gov);
  await (await ledger.append("CASE-SMOKE", "SAR_DRAFTED", k("note"))).wait();
  assert.deepStrictEqual((await ledger.verify("CASE-SMOKE")).valid, true);
  console.log("ok  audit ledger append + verify");

  // Mule network: 3rd bank report on a fresh account confirms it; appeal rejected slashes reporters
  const mule = await c("MuleAlertNetwork", bankA);
  const acct = k("salt-2026::ACC-SMOKE-" + Date.now());
  await (await mule.reportAccount(acct, k("e1"), k("sachet-v1"))).wait();
  await (await c("MuleAlertNetwork", bankB).reportAccount(acct, k("e2"), k("sachet-v1"))).wait();
  assert.strictEqual(Number((await mule.accounts(acct)).status), 2);
  console.log("ok  mule account confirmed at threshold");
  await (await c("MuleAlertNetwork", bankA).fileAppeal(acct)).wait();
  const before = await mule.stakeOf(bankA.address);
  await (await c("MuleAlertNetwork", gov).resolveAppeal(acct, false)).wait();
  assert.strictEqual(Number((await mule.accounts(acct)).status), 4);
  assert.ok((await mule.stakeOf(bankA.address)) < before);
  console.log("ok  appeal rejected, reporting bank slashed");

  // Decision provenance: authorized AI signer records; unauthorized signer is rejected
  const dp = await c("DecisionProvenance", aiSigner);
  const i = k("txn-smoke"), o = k("score=0.5"), m = k("sachet-v1");
  const digest = ethers.keccak256(coder.encode(["bytes32", "bytes32", "bytes32"], [i, o, m]));
  const sig = await aiSigner.signMessage(ethers.getBytes(digest));
  await (await dp.recordDecision(i, o, m, sig)).wait();
  const bad = await outsider.signMessage(ethers.getBytes(digest));
  await assert.rejects(c("DecisionProvenance", gov).recordDecision(i, o, m, bad), /unauthorized signer/);
  console.log("ok  signed decision recorded, forged one rejected");

  // Scheme registry: claim verifies against its version and not against a later one
  const sr = await c("SchemeRegistry", gov);
  const id = k("PM-KISAN"), clause = k("income < 2L; land <= 2 ha"), crit = k("profile-smoke");
  const claim = ethers.keccak256(coder.encode(["bytes32", "uint256", "bytes32", "bytes32", "bool"], [id, 1, clause, crit, true]));
  assert.strictEqual(await sr.verifyClaim(id, 1, crit, true, claim), true);
  await (await sr.publishVersion(id, k("income < 3L"), k("gazette-2027.pdf"))).wait();
  assert.strictEqual(await sr.verifyClaim(id, 2, crit, true, claim), false);
  console.log("ok  claim verifies against its own clause version only");
  console.log("ALL SMOKE CHECKS PASSED");
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
