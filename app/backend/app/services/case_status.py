"""
Case status transitions, following the product flow:

  Open ──analyst submits──▶ Pending review ──supervisor approves──▶ Reviewed ──supervisor closes──▶ Closed
                              │
                              └──supervisor returns──▶ Open

Only these moves are allowed. Each one is checked against the user's role.
"""

ALLOWED = {
    ("Open", "Pending review"): {"analyst"},
    ("Pending review", "Reviewed"): {"supervisor"},
    ("Pending review", "Open"): {"supervisor"},
    ("Reviewed", "Closed"): {"supervisor"},
}


def transition_error(current: str, target: str, role: str) -> str | None:
    """Returns None if the move is allowed, otherwise a reason string."""
    if current == target:
        return f"Case is already {target}."
    allowed_roles = ALLOWED.get((current, target))
    if allowed_roles is None:
        return f"Cannot move a case from {current} to {target}."
    if role not in allowed_roles:
        return f"Your role ({role}) cannot move a case from {current} to {target}."
    return None
