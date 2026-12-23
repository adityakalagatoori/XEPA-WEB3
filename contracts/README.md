# XEPA On-Chain: Consortium Financial-Integrity Ledger

Four Solidity contracts on Ethereum (Sepolia testnet), built on the XEPA AML prototype's audit ledger.

| Contract | What it does | Source project |
|---|---|---|
| `AuditLedger` | Append-only, hash-linked audit trail per investigation case | XEPA |
| `MuleAlertNetwork` | Banks stake to flag mule accounts (salted hashes). An account is confirmed at a threshold of independent banks. Wrong reports are slashed on appeal. | SACHET + XEPA |
| `DecisionProvenance` | Records AI decisions with input, output and model hashes, signed by an authorized signer | Satark / SQA |
| `SchemeRegistry` | Append-only scheme clause hashes tied to official sources. Verifies eligibility claims. Flags scam messages. | Sarkari Saathi |

No customer data goes on-chain. Only hashes, and governance-controlled membership and signers.

## Setup

```bash
npm install
cp .env.example .env      # fill in SEPOLIA_RPC_URL and a testnet-only key
npx hardhat test          # 22 tests
npx hardhat run scripts/deploy.js --network sepolia
```

Use a throwaway wallet with test ETH from a Sepolia faucet. Never use a wallet that holds real funds.

## Design notes

- **Threshold confirmation:** an account is confirmed only after `threshold` distinct member banks report it, so one bank cannot unilaterally blacklist a customer.
- **Staking:** banks must hold `minStake` to report. A wrong report is slashed by `slashAmount` on appeal (capped at the bank's stake).
- **Governance:** the deployer is the governance and authority address in this demo. A production version should use a multisig or DAO.
- **Signatures:** `DecisionProvenance` uses EIP-191 signatures via OpenZeppelin's `ECDSA`.

## Web app

The web app in `web/` covers all four contracts: audit case timeline and verification, mule reporting, stake, appeals and slashing, signed AI decisions, and scheme versions with claim checks and scam flags. The Roles tab shows which wallet role you hold.

## Run the full demo locally

```bash
npx hardhat node                                              # terminal 1: local chain on 127.0.0.1:8545
npx hardhat run scripts/deploy.js --network localhost         # writes web/deployments.json and web/abi/
npx hardhat run scripts/seed.js --network localhost           # demo members, stakes, reports, decision, scheme
npx hardhat run scripts/smoke.js --network localhost          # end-to-end checks
python -m http.server 8080 --directory web                    # terminal 2: open http://localhost:8080
```

In MetaMask, add a network with RPC `http://127.0.0.1:8545` and chain ID `31337`, then import the Hardhat test keys printed by `npx hardhat node`. Account 0 is governance, owner and authority. Accounts 1–3 are member banks. Account 4 is the AI signer.

To use Sepolia instead, fill in `.env`, run deploy with `--network sepolia`, and serve `web/`. Sepolia wallets need test ETH.

## Not yet built

- Stake withdrawal and a real governance token.
- Zero-knowledge proofs for private evidence checks.
