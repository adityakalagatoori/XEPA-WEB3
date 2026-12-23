from fastapi import APIRouter, HTTPException

from app.core.data_store import store
from app.core.session import issue_token
from app.schemas import LoginRequest


router = APIRouter(tags=["auth"])


@router.post("/auth/login")
def login(payload: LoginRequest) -> dict:
    user = next((user for user in store.users if user.email == payload.email), None)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    token = issue_token(user.email)
    return {"token": token, "user": user.model_dump()}

