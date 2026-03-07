from __future__ import annotations

import os
from typing import Any, Dict, List, Optional, Tuple

import httpx


class MLGatewayError(RuntimeError):
    pass


def get_ml_prediction_url() -> Optional[str]:
    url = os.getenv("ML_PREDICTION_URL")
    if not url:
        return None
    return url.strip() or None


async def forward_file_to_ml_service(
    *,
    filename: str,
    content_type: str,
    file_bytes: bytes,
    timeout_s: float = 120.0,
) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Forwards the uploaded dataset to an existing ML prediction system.

    Contract expectations (kept flexible on purpose):
    - POST to ML_PREDICTION_URL as multipart/form-data with field name `file`
    - Response JSON is either:
        - a list[dict] of container rows, OR
        - an object with a `predictions` key containing list[dict]
    """
    ml_url = get_ml_prediction_url()
    if not ml_url:
        raise MLGatewayError(
            "ML_PREDICTION_URL is not configured on the backend; cannot forward dataset."
        )

    files = {"file": (filename, file_bytes, content_type)}
    meta: Dict[str, Any] = {"ml_url": ml_url}

    try:
        async with httpx.AsyncClient(timeout=timeout_s) as client:
            resp = await client.post(ml_url, files=files)
        meta["ml_status_code"] = resp.status_code
        resp.raise_for_status()
    except httpx.HTTPError as e:
        raise MLGatewayError(f"Failed to call ML prediction service: {e}") from e

    try:
        payload = resp.json()
    except Exception as e:  # noqa: BLE001
        raise MLGatewayError("ML prediction service returned non-JSON response.") from e

    if isinstance(payload, list):
        if all(isinstance(x, dict) for x in payload):
            return payload, meta
        raise MLGatewayError("ML response JSON list must contain objects.")

    if isinstance(payload, dict) and isinstance(payload.get("predictions"), list):
        preds = payload["predictions"]
        if all(isinstance(x, dict) for x in preds):
            meta["ml_response_keys"] = sorted(list(payload.keys()))
            return preds, meta
        raise MLGatewayError("ML response `predictions` must contain objects.")

    raise MLGatewayError(
        "Unexpected ML response shape. Expected list[object] or {predictions: list[object]}."
    )

