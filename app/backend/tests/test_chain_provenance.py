from eth_account import Account
from eth_account.messages import encode_defunct
from fastapi.testclient import TestClient

from app.core.data_store import store
from app.main import create_app
from app.services import chain_provenance as cp
from app.services.chain_provenance import ChainConfigError


client = TestClient(create_app())
KEY = "0x" + "11" * 32  # throwaway test key, never funded


def setup_function() -> None:
    store.reset()


def analyst_headers() -> dict[str, str]:
    token = client.post("/api/auth/login", json={"email": "analyst@xepa.local"}).json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_signature_recovers_to_the_signer() -> None:
    i, o, m = cp.text_hash("case-1:title"), cp.text_hash("risk_score=80"), cp.text_hash("sachet-v1")
    sig = cp.sign_decision(i, o, m, KEY)
    digest = cp.decision_digest(i, o, m)
    recovered = Account.recover_message(encode_defunct(primitive=digest), signature=sig)
    assert recovered == Account.from_key(KEY).address


def test_digest_matches_abi_encoding() -> None:
    from eth_abi import encode
    from web3 import Web3

    i, o, m = cp.text_hash("a"), cp.text_hash("b"), cp.text_hash("c")
    assert cp.decision_digest(i, o, m) == Web3.keccak(encode(["bytes32", "bytes32", "bytes32"], [i, o, m]))


def test_text_hash_matches_keccak_of_utf8() -> None:
    from web3 import Web3

    assert cp.text_hash("salt-2026::ACC-88121") == Web3.keccak(text="salt-2026::ACC-88121")


def test_endpoint_records_score_and_audits_it(monkeypatch) -> None:
    def fake_record(case_id, title, risk_score, model):
        assert case_id == "case-1" and model == "sachet-v1"
        return {"tx_hash": "0xabc", "decision_id": 7, "signer": "0x1", "model_version": model}

    monkeypatch.setattr("app.routers.cases.record_risk_score", fake_record)
    response = client.post("/api/cases/case-1/provenance", headers=analyst_headers())
    assert response.status_code == 200
    assert response.json()["tx_hash"] == "0xabc"
    last = store.audit_blocks["case-1"][-1]
    assert last.event_type == "RISK_SCORE_RECORDED"
    assert last.event_data["decision_id"] == 7


def test_endpoint_reports_missing_signer_config(monkeypatch) -> None:
    def fail(*args, **kwargs):
        raise ChainConfigError("AI_SIGNER_PRIVATE_KEY is not set on the backend")

    monkeypatch.setattr("app.routers.cases.record_risk_score", fail)
    response = client.post("/api/cases/case-1/provenance", headers=analyst_headers())
    assert response.status_code == 503
    assert "AI_SIGNER_PRIVATE_KEY" in response.json()["detail"]


def test_endpoint_hides_cases_the_user_cannot_see() -> None:
    token = client.post("/api/auth/login", json={"email": "bank@xepa.local"}).json()["token"]
    response = client.post("/api/cases/case-1/provenance", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 404
