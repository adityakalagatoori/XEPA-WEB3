# XEPA Integrity Network: Product Flow

Written for: the product team and the people who will use it. This is how the product ships, not a demo script.

## Principles

1. **One path.** Every case moves through the same stages. Nobody sees a page they don't need.
2. **One next step.** Each screen shows what the user should do next, and nothing else competes with it.
3. **Plain status words.** Users see "Under review" or "Shared with banks", not "Confirmed on-chain" or "slashing".
4. **The ledger is invisible until it matters.** Each step is recorded automatically. The ledger is shown as a "Recorded ✓" badge, with a verify button on the audit trail.
5. **No demo controls in the product.** Tamper buttons, seed data, and test accounts stay out of the shipped UI.

## Who uses it

| Actor | Login | What they do | Home screen |
|---|---|---|---|
| **Analyst** | Yes | Investigates alerts and builds cases | Command Center: my cases |
| **Supervisor** | Yes | Reviews cases, shares flags with banks, decides appeals | Review queue |
| **Bank compliance officer** | Yes | Receives confirmed alerts for their own customers, acts on them, files appeals on a customer's behalf | Bank Portal |
| **AI model (service)** | No | Scores transactions. Its outputs are signed and recorded. | None |
| **Scheme authority** (government admin) | Yes, admin only | Publishes scheme clause versions | Scheme admin |
| **Citizen** | No | Checks a scheme's rules and checks whether a message is a scam | Public scheme checker |

## The flow

### Stage 1: Detect (automatic)
- The system scores transactions. Accounts above the risk threshold create an alert.
- The model's score is signed and recorded (AI Provenance). The analyst doesn't see this step, but the supervisor can open it from a case.
- **Analyst sees:** new cases appear in "My cases".

### Stage 2: Investigate (Analyst)
- Analyst opens a case, reviews accounts, the network graph, and the narrative.
- Every action writes an entry to the case audit trail.
- **Status:** Open.
- **Next step shown:** "Finish your review and send to a supervisor."

### Stage 3: Review (Supervisor)
- Supervisor reads the analyst's findings and the signed risk scores.
- They either send the case back with a note, or approve it.
- **Status:** Under review, then Approved.
- **Next step shown:** "Share the flagged accounts with partner banks."

### Stage 4: Share with banks (Supervisor, then Bank)
- The supervisor shares each flagged account with the consortium. Only a salted hash of the account goes out.
- An account is **Confirmed** once two different banks have flagged it.
- Each partner bank's compliance officer sees confirmed alerts for their own customers in the Bank Portal.
- **Status:** Shared with banks.

### Stage 5: Appeal (Customer, through their bank; then Supervisor)
- A customer can contest a flag through their bank. The bank files the appeal.
- While an appeal is open, the account is marked **Under appeal**. No new flags can be added.
- A supervisor decides:
  - **Upheld:** the flag stands, and the account returns to Confirmed.
  - **Rejected:** the flag is cleared, and the banks that reported it lose part of their stake.
- The customer is told the outcome through their bank.

### Stage 6: Close (Supervisor)
- Supervisor closes the case and files the suspicious-activity report (SAR).
- The final audit trail is recorded.
- **Status:** Closed.

### Public: Scheme checks and scam flags (Citizen)
- No login. The citizen selects a scheme, enters their profile, and sees whether they meet the current rules. The page shows which version of the rules was used.
- A citizen can paste a suspicious message. If it matches a flagged scam, they see a warning. They can also report it.

## Case status at a glance

| Status | Meaning | Who acts next |
|---|---|---|
| Open | Being investigated | Analyst |
| Under review | With supervisor | Supervisor |
| Shared with banks | Flags sent to consortium | Partner banks, then supervisor |
| Under appeal | Customer contesting a flag | Supervisor |
| Closed | Finished, SAR filed | Nobody |

## Edge cases

- **Wrong network or no wallet:** the screen blocks the action and says "Connect your wallet to record this step." Nothing else is disabled.
- **Transaction fails:** the user sees the reason in plain words, and the case stays where it was.
- **Backend edit detected:** the case shows "This case was changed outside XEPA. Contact your supervisor." The supervisor can see which step differs.
- **Model unavailable:** the case still works. The risk score shows "Unavailable" and is not recorded.

## What changes from the demo

- Remove the "Tamper Demo Block" button from the shipped UI.
- Remove the separate "Roles & contracts" page. Show the user's own role in the header instead.
- Rename pages to product words: "Consortium", "AI Provenance", "Scheme Registry" become "Shared alerts", "Model decisions", and "Scheme rules".
- Replace the seed data and test accounts with real onboarding.

## Open questions

1. Do partner banks need a wallet, or can the platform hold their keys (custodial)? A custodial approach is simpler for bank staff, but it changes who controls the keys.
2. Who is the governance decision-maker: one supervisor, or two supervisors signing together?
3. Does a customer appeal directly, or only through their bank?
