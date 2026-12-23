# XEPA Integrity Network

**Team Goal Diggers** · IIT Hyderabad Blockchain Hackathon (Elan & nVision 2027)

*Follow the money. Stop the mule.*

A consortium financial-integrity platform for banks and regulators. It has two parts:

- **XEPA app** (`app/`): the analyst, supervisor and bank workflow for money-laundering and mule-account cases.
- **On-chain layer** (`contracts/`): four Solidity contracts on Ethereum that make case records tamper-evident, let banks share flags without sharing customer data, record AI scores with their model, and publish scheme rules that can be checked.

## Links

- **Live app:** https://xepa-web3.vercel.app
- **Demo video:** https://youtu.be/J2hXN_FJO2k
- **Abstract:** [docs/XEPA_Abstract.pdf](docs/XEPA_Abstract.pdf)
- **Contracts:** [live on Sepolia](#live-on-ethereum-sepolia)

## Try the live app

Open https://xepa-web3.vercel.app and sign in as `analyst@xepa.local`, `supervisor@xepa.local` or `bank@xepa.local`. No password or wallet is needed to look around, and shared alerts and signed decisions are read from Sepolia.

The hosted version has two limits: case changes are temporary and can reset at any time, and "Record risk score on-chain" is off because the signing key is not hosted. Use the [local chain](#full-demo-on-a-local-chain-try-every-action) to try every action.

## Demo video (3:51)

[![Watch the XEPA demo video](docs/screenshots/video-thumbnail.jpg)](https://youtu.be/J2hXN_FJO2k)

Watch on YouTube: https://youtu.be/J2hXN_FJO2k

## Live on Ethereum Sepolia

| Contract | Address |
|---|---|
| AuditLedger | [`0x110FfB1E2bd9911A3de0F459eEe9b5f3F97aFBdf`](https://sepolia.etherscan.io/address/0x110FfB1E2bd9911A3de0F459eEe9b5f3F97aFBdf) |
| MuleAlertNetwork | [`0xb539A3dA6aB87077a6fE5a454e8E2FF926A7fb8A`](https://sepolia.etherscan.io/address/0xb539A3dA6aB87077a6fE5a454e8E2FF926A7fb8A) |
| DecisionProvenance | [`0x6c93eA4DFFe42F4A2bCB639A8F66746ab3327aa4`](https://sepolia.etherscan.io/address/0x6c93eA4DFFe42F4A2bCB639A8F66746ab3327aa4) |
| SchemeRegistry | [`0xcaF071b599A826e4c1304b39C63e998DaBa12814`](https://sepolia.etherscan.io/address/0xcaF071b599A826e4c1304b39C63e998DaBa12814) |

## Screenshots

| Case: money trail and signed score | Two banks confirm a mule account |
|---|---|
| ![Case page](docs/screenshots/case.jpg) | ![Shared alerts](docs/screenshots/shared-alerts.jpg) |

| Edited evidence is caught | Dashboard |
|---|---|
| ![Tampering detected](docs/screenshots/tamper-caught.jpg) | ![Dashboard](docs/screenshots/dashboard.jpg) |

## The problem

1. Case records can be changed after the fact, and nobody can prove it.
2. One bank's suspicion can freeze a customer, with no check from other banks.
3. An AI risk score can't be traced back to the model and inputs that produced it.
4. Citizens can't verify scheme rules or spot scam messages that imitate a scheme.

## What it does

| Problem | Where it is solved | How |
|---|---|---|
| Records can be edited | `AuditLedger` + case audit page | Each case event is hash-linked. The app anchors its audit blocks on-chain and flags any backend block that no longer matches its anchor. |
| One bank acts alone | `MuleAlertNetwork` + Shared alerts page | Accounts are shared as salted hashes. An account is confirmed only when two independent member banks report it. Banks stake; a wrong flag costs the reporting banks part of their stake on appeal. Only member banks can file appeals. |
| Untraceable AI scores | `DecisionProvenance` + case provenance panel | Each risk score is recorded with its input, output and model hash, signed by an authorized AI signer. |
| Unverifiable scheme rules | `SchemeRegistry` + public checker at `/check` | Rule versions are published as hashes tied to the official source and never overwritten. An applicant creates a claim code, and anyone can check it against the version it was made under, without logging in. Scam messages can be flagged and looked up. |

## The case workflow

Each case follows the same stages (see `docs/PRODUCT_FLOW.md`):

1. **Open:** the analyst investigates. Every action is written to the audit trail.
2. **Pending review:** the analyst submits the case to a supervisor.
3. **Reviewed:** the supervisor approves, and flagged accounts go to partner banks.
4. **Closed:** the supervisor closes the case.

Status changes are enforced by the backend, by role, and each one is written to the audit trail.

## Roles

- **Analyst:** works cases.
- **Supervisor:** reviews, approves, closes, and decides appeals through governance.
- **Bank compliance officer:** checks their own customers against the consortium and acts on confirmed alerts.
- **AI signer:** a model service account that records signed risk scores.
- **Governance:** a multisig in production (for example 2-of-3). The demo uses the deployer account.

## Repository layout

```
contracts/   Hardhat project: Solidity contracts, tests, deploy/seed/smoke scripts
app/
  backend/   FastAPI: auth, cases, transactions, audit, workflow, status transitions
  frontend/  React + Vite: role-based screens and on-chain panels
docs/        XEPA_Abstract.pdf, PRODUCT_FLOW.md, DEMO_STORYLINE.md
```

## Quick start (reads the live Sepolia contracts)

Requirements: Node 20+, Python 3.12+. No wallet, key or `.env` file is needed to look around.

**1. Backend** (terminal 1)
```bash
cd app/backend
python -m venv .venv
.venv\Scripts\activate           # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**2. Frontend** (terminal 2)
```bash
cd app/frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open http://127.0.0.1:5173 and sign in as `analyst@xepa.local`, `supervisor@xepa.local` or `bank@xepa.local`. No password is needed. The public checker is at http://127.0.0.1:5173/check. No scheme rules are published on Sepolia yet, so use the local chain below to try claims.

Keep port 5173: the local backend only accepts requests from that address.

## Full demo on a local chain (try every action)

On Sepolia, only member banks and governance can write. A local chain gives you all of those roles for free.

**1. Contracts**
```bash
cd contracts
npm install
npx hardhat node                                          # keep running in its own terminal
npx hardhat run scripts/deploy.js --network localhost     # also points the frontend at the local chain
npx hardhat run scripts/seed.js --network localhost       # demo banks, stakes, reports and scheme rules
npx hardhat run scripts/smoke.js --network localhost      # optional: 5 end-to-end checks
```

**2. Backend with the score signer.** `npx hardhat node` prints its test accounts. Use the private key of **Account #4**, the demo AI signer. These keys are public, so never use them on a real network.

```bash
# macOS/Linux/Git Bash
export CHAIN_RPC_URL=http://127.0.0.1:8545
export AI_SIGNER_PRIVATE_KEY=<private key of Account #4>
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
```powershell
# Windows PowerShell
$env:CHAIN_RPC_URL="http://127.0.0.1:8545"
$env:AI_SIGNER_PRIVATE_KEY="<private key of Account #4>"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

| Backend variable | Needed for | Default |
|---|---|---|
| `CHAIN_RPC_URL` | "Record risk score on-chain" | `http://127.0.0.1:8545` |
| `AI_SIGNER_PRIVATE_KEY` | "Record risk score on-chain" | none, so that button returns an error |
| `DEPLOYMENTS_FILE` | using another deployment | `contracts/web/deployments.json` |
| `ANTHROPIC_API_KEY` | AI-written case reports | none, so a built-in template is used |

**3. MetaMask.** Add a network with RPC `http://127.0.0.1:8545` and chain ID `31337`, then import the test accounts you need: Account #0 is governance, and #1 to #3 are member banks.

**4. Frontend.** Start it as in the quick start. If you set `VITE_CHAIN_RPC_URL` in `app/frontend/.env`, remove it.

To go back to Sepolia: `git checkout contracts/web app/frontend/src/chain`

## Deploy to a public testnet (Sepolia)

1. Create a testnet-only wallet and fund it from a Sepolia faucet.
2. Copy `contracts/.env.example` to `contracts/.env` and set `SEPOLIA_RPC_URL`, `DEPLOYER_PRIVATE_KEY`, and optionally `GOVERNANCE_ADDRESS` (a multisig).
3. Run `npx hardhat run scripts/deploy.js --network sepolia`.
   This also updates the addresses and ABIs in `app/frontend/src/chain/`.
4. Run `npx hardhat run scripts/setup-sepolia.js --network sepolia` to register the scoring model and authorize the signer.

Never commit `.env`.

## Deploy the web app (Vercel)

The frontend and backend deploy together from `app/` (see `app/vercel.json`). In the Vercel project settings, set Root Directory to `app` and `XEPA_SESSION_SECRET` to a long random value. With the GitHub repo connected, each push to `main` deploys automatically. To deploy by hand, run `vercel deploy --prod` from the repository root.

## Limitations

- **Demo data:** the seed data and test accounts are synthetic.
- **Where the demo runs:** the contracts are live on Sepolia. The video demo was recorded on a local Hardhat chain with test wallets.
- **Scoring:** risk scores come from fixed rules, not a trained model. The model name stored on Sepolia still reads "LightGBM stack". That label was a mistake, and the contract doesn't allow a registered model to be renamed.
- **Scheme claims:** the checker proves that a claim code matches a rule version and a set of details. It doesn't decide eligibility.
- **Scam lookup:** it finds only messages with exactly the same text.
- **Trust in off-chain systems:** the chain proves who signed a score and what was committed. It does not prove that the model's output is correct.
- **Governance:** governance is a single account, both locally and on Sepolia. Production should use a multisig.
- **Stakes:** banks can't withdraw stake yet.
- **Bank keys:** the design calls for bank-controlled KMS or HSM signing. This repo does not implement that integration.
- **Persistence:** the backend stores data in memory and resets on restart.

## Tests

| Suite | Command | Count |
|---|---|---|
| Contracts | `cd contracts && npx hardhat test` | 24 |
| Backend | `cd app/backend && python -m pytest -q` | 18 |
| Frontend | `cd app/frontend && npm test` | 7 |
| End-to-end on-chain checks | `cd contracts && npx hardhat run scripts/smoke.js --network localhost` | 5 |
