// Demo data for a local chain: members, stakes, reports, a confirmed account, a signed decision, scheme versions.
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "web", "deployments.json")));
  const [gov, bankA, bankB, bankC, aiSigner] = await ethers.getSigners();
  const attach = (name, signer) => ethers.getContractAt(name, d.addresses[name], signer);
  const h = (s) => ethers.keccak256(ethers.toUtf8Bytes(s));

  const mule = await attach("MuleAlertNetwork", gov);
  for (const b of [bankA, bankB, bankC]) {
    await (await mule.addMember(b.address)).wait();
    await (await mule.connect(b).stake({ value: ethers.parseEther("0.05") })).wait();
  }
  const acct = h("salt-2026::ACC-88121");
  await (await mule.connect(bankA).reportAccount(acct, h("evidence-A"), h("sachet-v1"))).wait();
  await (await mule.connect(bankB).reportAccount(acct, h("evidence-B"), h("sachet-v1"))).wait();

  const dp = await attach("DecisionProvenance", gov);
  await (await dp.setSigner(aiSigner.address, true)).wait();
  await (await dp.registerModel(h("sachet-v1"), "sachet-v1 (rule-based scoring)")).wait();

  const sr = await attach("SchemeRegistry", gov);
  await (await sr.publishVersion(h("PM-KISAN"), h("income < 2L; land <= 2 ha"), h("gazette-2026.pdf"))).wait();

  const ledger = await attach("AuditLedger", gov);
  await (await ledger.append("CASE-2026-001", "CASE_OPENED", h("case opened"))).wait();
  await (await ledger.append("CASE-2026-001", "ALERT_REVIEWED", h("alert reviewed"))).wait();

  console.log("Seeded. Accounts: gov =", gov.address, "| bankA/B/C =", bankA.address, bankB.address, bankC.address, "| AI signer =", aiSigner.address);
  console.log("Demo account hash: ", acct);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
