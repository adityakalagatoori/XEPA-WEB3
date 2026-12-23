"""Read-only relay to a public Sepolia node, for browsers whose network blocks public RPC hosts.

Only read methods are allowed, and only against XEPA's own contracts, so this is not an open proxy.
"""

import os
from typing import Any

import httpx
from fastapi import APIRouter, Body, HTTPException

router = APIRouter(tags=["chain"])

UPSTREAM = os.getenv("SEPOLIA_READ_RPC_URL", "https://ethereum-sepolia-rpc.publicnode.com")
CONTRACTS = {
    "0x110ffb1e2bd9911a3de0f459eee9b5f3f97afbdf",  # AuditLedger
    "0x6c93ea4dffe42f4a2bcb639a8f66746ab3327aa4",  # DecisionProvenance
    "0xcaf071b599a826e4c1304b39c63e998daba12814",  # SchemeRegistry
    "0xb539a3da6ab87077a6fe5a454e8e2ff926a7fb8a",  # MuleAlertNetwork
}
MAX_BATCH = 50


def is_allowed(call: Any) -> bool:
    if not isinstance(call, dict):
        return False
    method, params = call.get("method"), call.get("params") or []
    if method in ("eth_blockNumber", "eth_chainId"):
        return True
    if method not in ("eth_call", "eth_getLogs") or not isinstance(params, list) or not params:
        return False
    target = params[0].get("to" if method == "eth_call" else "address") if isinstance(params[0], dict) else None
    return isinstance(target, str) and target.lower() in CONTRACTS


@router.post("/chain/rpc")
async def relay(payload: Any = Body(...)) -> Any:
    calls = payload if isinstance(payload, list) else [payload]
    if not calls or len(calls) > MAX_BATCH or not all(is_allowed(call) for call in calls):
        raise HTTPException(status_code=403, detail="Only reads of XEPA contracts are allowed")
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.post(UPSTREAM, json=payload)
            response.raise_for_status()
            return response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(status_code=502, detail="Chain node not reachable") from exc
