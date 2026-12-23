from fastapi.testclient import TestClient

from app.core.data_store import store
from app.main import create_app
from app.services.case_status import transition_error


client = TestClient(create_app())


def setup_function() -> None:
    store.reset()


def login(email: str) -> dict[str, str]:
    response = client.post("/api/auth/login", json={"email": email})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['token']}"}


def analyst_headers() -> dict[str, str]:
    return login("analyst@xepa.local")


def supervisor_headers() -> dict[str, str]:
    return login("supervisor@xepa.local")


def bank_headers() -> dict[str, str]:
    return login("bank@xepa.local")


def case_status(case_id: str, headers: dict[str, str]) -> str:
    return next(c for c in client.get("/api/cases", headers=headers).json()["cases"] if c["id"] == case_id)["status"]


def set_status(case_id: str, status: str, headers: dict[str, str]):
    return client.post(f"/api/cases/{case_id}/status", json={"status": status}, headers=headers)


def test_analyst_submits_case_for_review() -> None:
    response = set_status("case-1", "Pending review", analyst_headers())
    assert response.status_code == 200
    assert response.json()["previous_status"] == "Open"
    assert case_status("case-1", supervisor_headers()) == "Pending review"


def test_status_change_is_recorded_in_audit_trail() -> None:
    set_status("case-1", "Pending review", analyst_headers())
    blocks = store.audit_blocks["case-1"]
    last = blocks[-1]
    assert last.event_type == "STATUS_CHANGED"
    assert last.event_data == {"from": "Open", "to": "Pending review"}
    assert last.investigator_id == "user-1"


def test_analyst_cannot_approve_a_case() -> None:
    set_status("case-1", "Pending review", analyst_headers())
    response = set_status("case-1", "Reviewed", analyst_headers())
    assert response.status_code == 409
    assert case_status("case-1", supervisor_headers()) == "Pending review"


def test_supervisor_approves_then_closes() -> None:
    set_status("case-1", "Pending review", analyst_headers())
    assert set_status("case-1", "Reviewed", supervisor_headers()).status_code == 200
    assert set_status("case-1", "Closed", supervisor_headers()).status_code == 200
    assert case_status("case-1", supervisor_headers()) == "Closed"


def test_supervisor_can_return_a_case_to_the_analyst() -> None:
    set_status("case-1", "Pending review", analyst_headers())
    assert set_status("case-1", "Open", supervisor_headers()).status_code == 200


def test_skipping_a_stage_is_rejected() -> None:
    response = set_status("case-1", "Closed", analyst_headers())
    assert response.status_code == 409
    assert "Cannot move a case" in response.json()["detail"]


def test_bank_user_cannot_see_or_change_internal_cases() -> None:
    response = set_status("case-1", "Pending review", bank_headers())
    assert response.status_code == 404


def test_transition_helper_rules() -> None:
    assert transition_error("Open", "Pending review", "analyst") is None
    assert transition_error("Open", "Pending review", "supervisor") is not None
    assert transition_error("Reviewed", "Reviewed", "supervisor") == "Case is already Reviewed."
    assert transition_error("Closed", "Open", "supervisor") is not None
