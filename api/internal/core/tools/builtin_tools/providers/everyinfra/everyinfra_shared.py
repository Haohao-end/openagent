"""Shared HTTP client helpers for the optional EveryInfra built-in provider."""

from __future__ import annotations

import json
import os
import uuid
from typing import Any

import requests

from internal.exception import FailException
from internal.lib.safe_http_client import safe_request

DEFAULT_EVERYINFRA_API_BASE = "https://api.everyinfra.com"
DEFAULT_TIMEOUT_SECONDS = 30
MAX_OUTPUT_CHARS = 12000


def resolve_everyinfra_api_key() -> str:
    """Resolve the optional EveryInfra API key from environment."""
    return os.getenv("EVERYINFRA_API_KEY", "").strip()


def resolve_everyinfra_api_base() -> str:
    """Resolve the EveryInfra API base URL."""
    base = os.getenv("EVERYINFRA_API_BASE", "").strip() or DEFAULT_EVERYINFRA_API_BASE
    return base.rstrip("/")


def _redact_secret(text: str, secret: str) -> str:
    if not text or not secret:
        return text
    return text.replace(secret, "[REDACTED]")


def _extract_error_message(response: requests.Response, api_key: str) -> str:
    try:
        payload = response.json()
    except Exception:
        return _redact_secret((response.text or "").strip()[:300], api_key)

    if isinstance(payload, dict):
        error = payload.get("error")
        if isinstance(error, dict):
            detail = error.get("message") or error.get("detail") or error.get("code")
            if detail:
                return _redact_secret(str(detail).strip()[:300], api_key)
        for key in ("message", "detail", "error", "msg"):
            detail = payload.get(key)
            if detail:
                return _redact_secret(str(detail).strip()[:300], api_key)

    return _redact_secret(str(payload).strip()[:300], api_key)


def request_everyinfra_json(
    method: str,
    path: str,
    *,
    json_body: dict[str, Any] | None = None,
    params: dict[str, Any] | None = None,
    require_auth: bool = True,
    timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS,
    idempotent: bool = False,
) -> Any:
    """Send an SSRF-safe JSON request to EveryInfra and return the decoded payload."""
    api_key = resolve_everyinfra_api_key()
    if require_auth and not api_key:
        raise FailException("未配置 EVERYINFRA_API_KEY 环境变量")

    headers: dict[str, str] = {
        "Accept": "application/json",
        "User-Agent": "OpenAgent-EveryInfra/0.1",
    }
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    if json_body is not None:
        headers["Content-Type"] = "application/json"
    if idempotent:
        headers["Idempotency-Key"] = str(uuid.uuid4())

    url = f"{resolve_everyinfra_api_base()}/{path.lstrip('/')}"
    try:
        response = safe_request(
            method,
            url,
            params=params,
            json=json_body,
            headers=headers,
            timeout=timeout_seconds,
        )
    except FailException:
        raise
    except Exception as exc:
        detail = _redact_secret(str(exc).strip()[:200], api_key)
        raise FailException(f"EveryInfra 请求异常：{detail or type(exc).__name__}") from exc

    try:
        response.raise_for_status()
    except requests.HTTPError as exc:
        detail = _extract_error_message(response, api_key)
        message = f"EveryInfra 请求失败：HTTP {response.status_code}"
        if detail:
            message = f"{message} - {detail}"
        raise FailException(message) from exc

    try:
        return response.json()
    except Exception as exc:
        raise FailException("EveryInfra 响应不是有效 JSON") from exc


def format_json_output(payload: Any, *, max_chars: int = MAX_OUTPUT_CHARS) -> str:
    """Serialize structured JSON output while capping length for LLM context safety."""
    rendered = json.dumps(payload, ensure_ascii=False, indent=2)
    if len(rendered) <= max_chars:
        return rendered
    return rendered[: max_chars - 32] + "\n... [truncated]"
