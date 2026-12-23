"""
Backend AI signer.

The risk-scoring service signs each case's risk score with its own key and submits it to the
DecisionProvenance contract. Analysts never hold the signing key.

Configuration (backend environment, never committed):
  CHAIN_RPC_URL          RPC endpoint, e.g. http://127.0.0.1:8545 or a Sepolia RPC
  AI_SIGNER_PRIVATE_KEY  key of the authorized AI signer (must be funded for gas)
  DEPLOYMENTS_FILE       optional path to deployments.json (defaults to contracts/web/deployments.json);
                         the ABI is read from the abi/ folder next to it
"""

import json
import os
from pathlib import Path

from eth_account import Account
from eth_account.messages import encode_defunct
from eth_abi import encode
from web3 import Web3

REPO_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_DEPLOYMENTS = REPO_ROOT / "contracts" / "web" / "deployments.json"
MODEL_VERSION = "sachet-v1"  # must be registered on DecisionProvenance (the seed script does this)


class ChainConfigError(RuntimeError):
    pass


def text_hash(text: str) -> bytes:
    """Same as keccak256(toUtf8Bytes(text)) in the frontend and the tests."""
    return Web3.keccak(text=text)


def decision_digest(input_hash: bytes, output_hash: bytes, model_hash: bytes) -> bytes:
    """keccak256(abi.encode(bytes32, bytes32, bytes32)), the value the contract checks."""
    return Web3.keccak(encode(["bytes32", "bytes32", "bytes32"], [input_hash, output_hash, model_hash]))


def sign_decision(input_hash: bytes, output_hash: bytes, model_hash: bytes, private_key: str) -> bytes:
    """EIP-191 signature over the digest, matching signer.signMessage(getBytes(digest)) in the frontend."""
    digest = decision_digest(input_hash, output_hash, model_hash)
    signed = Account.sign_message(encode_defunct(primitive=digest), private_key=private_key)
    return signed.signature


def _deployment() -> dict:
    path = Path(os.getenv("DEPLOYMENTS_FILE", DEFAULT_DEPLOYMENTS))
    if not path.exists():
        raise ChainConfigError(f"deployments file not found: {path}")
    return json.loads(path.read_text(encoding="utf-8"))


def _web3() -> Web3:
    url = os.getenv("CHAIN_RPC_URL", "http://127.0.0.1:8545")
    w3 = Web3(Web3.HTTPProvider(url, request_kwargs={"timeout": 20}))
    if not w3.is_connected():
        raise ChainConfigError(f"cannot reach chain at {url}")
    return w3


def record_risk_score(case_id: str, title: str, risk_score: int, model_version: str) -> dict:
    """Signs and submits a case's risk score. Returns the transaction hash and the decision id."""
    private_key = os.getenv("AI_SIGNER_PRIVATE_KEY")
    if not private_key:
        raise ChainConfigError("AI_SIGNER_PRIVATE_KEY is not set on the backend")

    deployment = _deployment()
    abi_path = Path(os.getenv("DEPLOYMENTS_FILE", DEFAULT_DEPLOYMENTS)).parent / "abi" / "DecisionProvenance.json"
    abi = json.loads(abi_path.read_text(encoding="utf-8"))
    w3 = _web3()
    contract = w3.eth.contract(address=Web3.to_checksum_address(deployment["addresses"]["DecisionProvenance"]), abi=abi)

    input_hash = text_hash(f"{case_id}:{title}")
    output_hash = text_hash(f"risk_score={risk_score}")
    model_hash = text_hash(model_version)
    signature = sign_decision(input_hash, output_hash, model_hash, private_key)

    account = Account.from_key(private_key)
    tx = contract.functions.recordDecision(input_hash, output_hash, model_hash, signature).build_transaction({
        "from": account.address,
        "nonce": w3.eth.get_transaction_count(account.address),
        "chainId": w3.eth.chain_id,
        "gasPrice": w3.eth.gas_price,
    })
    tx["gas"] = w3.eth.estimate_gas(tx)
    signed_tx = account.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=60)
    if receipt.status != 1:
        raise ChainConfigError("recordDecision transaction reverted")

    decision_count = contract.functions.decisionCount().call()
    return {
        "tx_hash": tx_hash.hex(),
        "decision_id": decision_count - 1,
        "signer": account.address,
        "model_version": model_version,
    }
