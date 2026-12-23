# XEPA On-Chain: Demo Storyline and Page Sequence

Target length: 4 to 5 minutes. Written for: the person recording the demo, then the judges watching it.

## The one-line story

A bank's suspicion can freeze a customer's life, and the paper trail behind it can be quietly edited.
XEPA puts that trail on a shared ledger, so no single party can change it, and no single bank can act alone.

## Characters (use these names on screen)

- **Analyst Meera**: investigates a suspicious account in the XEPA dashboard.
- **Bank A, Bank B, Bank C**: member banks in the consortium. Each has a stake.
- **Customer Ravi**: the account holder who appeals a wrong flag.
- **Governance**: the consortium's arbiter, who decides appeals.
- **AI Signer**: the fraud model's authorized signing key.
- **Citizen Asha**: checks whether she qualifies for a scheme.

## Pre-flight checklist (do this before recording, not on camera)

1. Start the local chain: `npx hardhat node`
2. Deploy and seed: `npx hardhat run scripts/deploy.js --network localhost`, then `npx hardhat run scripts/seed.js --network localhost`
3. Nothing to copy: `deploy.js` updates the frontend (`app/frontend/src/chain/`) for you
4. Start the XEPA backend and frontend as usual
5. In the wallet, import the five Hardhat accounts: governance, Bank A, Bank B, Bank C, AI Signer. Keep each on a separate browser profile, or switch accounts between scenes.
6. Use a **fresh** account ID for the mule scene (`ACC-88125`), so the threshold flow runs live. The seeded `ACC-88121` is already confirmed and is only for the dashboard panel.
7. Open the case audit page once before recording, so the backend blocks for `case-1` are loaded.

## Sequence

### Scene 1: Hook (0:00 to 0:25)

**Show:** Login screen, then the AML Command Center.
**Say:** "Every year, flagged accounts get frozen on one bank's word. And the case files behind those decisions can be changed after the fact. XEPA fixes both. Let me show you."

### Scene 2: Command Center, with the chain panel (0:25 to 0:55)

**Page:** `/dashboard` (nav: Review queue, as supervisor)
**Show:** Scroll to the new **On-chain** panel. It shows the network, the decisions recorded, the scheme versions published, and the status of the demo account.
**Say:** "The existing dashboard tracks the money. This panel shows what is anchored on a public ledger. Four contracts are live."

### Scene 3: The case, and an edit that gets caught (0:55 to 1:50)

**Page:** `/cases/case-1` then `/cases/case-1/audit`
**Do:**
1. Open the case and its timeline. The on-chain panel above it shows 0 of N blocks anchored.
2. Click **Anchor on-chain**. The existing backend blocks are written to the `AuditLedger` contract, one transaction per block.
3. Click **Verify on-chain**. It shows "All N anchored block(s) match the backend."
4. Click the **Tamper Demo Block (dev only)** button. It appears only when the app runs with `npm run dev`, so record in dev mode. This edits the backend copy.
5. Click **Verify on-chain** again. It now reports "Backend block 1 does not match its on-chain anchor." The panel compares each backend block with its anchored hash, so a local edit is caught even though the chain's own links are intact.

**Say:** "Analyst Meera's case trail is anchored. When someone edits the local copy, the anchored hash no longer matches, and the chain points to the exact block that changed."

### Scene 4: Consortium flags a mule, and a wrong flag gets slashed (1:50 to 3:20)

**Page:** `/network` (nav: Shared alerts)
**Do:**
1. As **Bank A**, connect the wallet. Enter account `ACC-88125` with salt `salt-2026`. Click **Report**. Status: Flagged, 1 report.
2. As **Bank B**, report the same account. Status: **Confirmed**, 2 reports. Mention that Bank A's name was never sent to the chain, only a salted hash.
3. As **Ravi** (any wallet), click **File appeal**. Status: Appealed.
4. As **Governance**, click **Reject and slash**. Status: Cleared. Switch to Bank A's wallet and point at "Your stake", which has dropped.

**Say:** "One bank's suspicion is not enough. Two independent banks confirm, and the customer can contest. If the flag was wrong, the bank that made it pays. Notice the chain never saw the customer's name."

### Scene 5: The AI decision is signed, and a forgery is refused (3:20 to 3:50)

**Page:** `/decisions` (nav: Model decisions)
**Do:**
1. As **AI Signer**, record the decision: input `txn-batch-9`, output `score=0.93`, model `sachet-v1`. The wallet asks for a signature. Approve it.
2. As a random wallet (not an AI signer), try to record a decision. It fails with "unauthorized signer."

**Say:** "Every AI decision is tied to the model that made it. Forged records are refused on-chain, so an auditor can prove which model said what."

### Scene 6: Scheme rules, with versioning, and a scam flag (3:50 to 4:25)

**Page:** `/schemes` (nav: Scheme rules, supervisor view; the public checker is at `/check`)
**Do:**
1. Load **PM-KISAN**. It shows v1 (income under 2L, land up to 2 ha).
2. As the **authority**, publish v2 (income under 3L). Note that v1 stays on-chain.
3. As **Citizen Asha**, check her claim (income 2.5L, land 1.2 ha) against v1. It verifies. Check the same claim against v2. It does not match.
4. Paste a scam SMS ("Apply now for PM-KISAN at bit.ly/x") and flag it.

**Say:** "Asha can prove what the rule said when she applied. Old versions never disappear, and fake scheme messages can be flagged once and for all."

### Scene 7: Close (4:25 to 4:50)

**Show:** The dashboard panel again, or the storyline's last slide.
**Say:** "Four modules, one shared ledger. Next steps: real bank pilots, zero-knowledge proofs for private evidence, and a multisig for governance. Thank you."

## Recording notes

- Keep wallet pop-ups visible. Judges should see that every action is signed.
- If a transaction is slow, say so and keep talking. Do not cut it.
- Do not show `.env`, private keys, or the terminal with keys printed.
- If something fails on camera, re-run the scene with a new account ID.
