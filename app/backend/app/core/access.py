from app.core.data_store import store
from app.models import User


def accessible_case_ids(user: User) -> set[str]:
    if user.role == "supervisor":
        # Flagged cases, plus any case that has left the Open stage (waiting for review, approved or closed).
        flagged = {account.case_id for account in store.accounts if account.is_flagged}
        submitted = {case.id for case in store.cases if case.status != "Open"}
        return flagged | submitted
    return {case.id for case in store.cases if case.assigned_to == user.id}
