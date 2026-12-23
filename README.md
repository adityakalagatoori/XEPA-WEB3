# XEPA Integrity Network

A consortium financial-integrity platform for banks and regulators. It has two parts:

- **XEPA app** (`app/`): the analyst, supervisor and bank workflow for money-laundering and mule-account cases.
- **On-chain layer** (`contracts/`): four Solidity contracts on Ethereum that make case records tamper-evident, let banks share flags without sharing customer data, record AI scores with their model, and publish scheme rules that can be checked.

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
| Unverifiable scheme rules | `SchemeRegistry` + public checker at `/check` | Rule versions are published as hashes tied to the official source and never overwritten. Citizens check a claim against the version it was made under, without logging in. Scam messages can be flagged. |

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
- **Governance:** a multisig in production (for example 2-of-3). The local demo uses the deployer account.

## Repository layout

```
contracts/   Hardhat project: Solidity contracts, tests, deploy/seed/smoke scripts
app/
  backend/   FastAPI: auth, cases, transactions, audit, workflow, status transitions
  frontend/  React + Vite: role-based screens and on-chain panels
docs/        PRODUCT_FLOW.md, DEMO_STORYLINE.md
```

## Run it locally

Requirements: Node 20+, Python 3.12+.

**1. Contracts**
```bash
cd contracts
npm install
npx hardhat test                                    # 24 contract tests
npx hardhat node                                    # terminal 1: local chain on 127.0.0.1:8545
npx hardhat run scripts/deploy.js --network localhost
npx hardhat run scripts/seed.js --network localhost
npx hardhat run scripts/smoke.js --network localhost
```
`deploy.js` writes `web/deployments.json` and the ABIs. Copy them into `app/frontend/src/chain/` (the folder ships with the local deployment).

**2. Backend**
```bash
cd app/backend
python -m venv .venv
.venv\Scripts\activate           # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q              # 12 backend tests
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**3. Frontend**
```bash
cd app/frontend
npm install
npm test                         # 7 frontend tests
npm run dev -- --host 127.0.0.1 --port 5173
```

Open http://127.0.0.1:5173. Sign in with `analyst@xepa.local`, `supervisor@xepa.local` or `bank@xepa.local`. The on-chain pages need MetaMask on chain `31337`, connected to a Hardhat test account.

The public scheme checker is at http://127.0.0.1:5173/check and needs no login.

## Deploy to a public testnet (Sepolia)

1. Create a testnet-only wallet and fund it from a Sepolia faucet.
2. Copy `contracts/.env.example` to `contracts/.env` and set `SEPOLIA_RPC_URL`, `DEPLOYER_PRIVATE_KEY`, and optionally `GOVERNANCE_ADDRESS` (a multisig).
3. Run `npx hardhat run scripts/deploy.js --network sepolia`.
4. Copy the new `deployments.json` and ABIs into `app/frontend/src/chain/`, then set `VITE_CHAIN_RPC_URL` to your RPC URL.

Never commit `.env`.

## Limitations

- **Demo data:** the seed data and test accounts are synthetic.
- **Local chain:** the demo runs on a local Hardhat chain. Sepolia deployment needs a funded key.
- **Trust in off-chain systems:** the chain proves who signed a score and what was committed. It does not prove that the model's output is correct.
- **Governance:** the local demo's governance is a single account. Production should use a multisig.
- **Stakes:** banks can't withdraw stake yet.
- **Bank keys:** the design calls for bank-controlled KMS or HSM signing. This repo does not implement that integration.
- **Persistence:** the backend stores data in memory and resets on restart.

## Tests

| Suite | Command | Count |
|---|---|---|
| Contracts | `cd contracts && npx hardhat test` | 24 |
| Backend | `cd app/backend && python -m pytest -q` | 12 |
| Frontend | `cd app/frontend && npm test` | 7 |
| End-to-end on-chain checks | `cd contracts && npx hardhat run scripts/smoke.js --network localhost` | 5 |
