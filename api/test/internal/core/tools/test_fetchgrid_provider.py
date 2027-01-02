"""Offline unit tests for the optional FetchGrid built-in provider."""

from __future__ import annotations

import json
from unittest.mock import MagicMock, patch

import pytest
import requests

from internal.core.tools.builtin_tools.providers.fetchgrid import (
    fetchgrid_instagram,
    fetchgrid_social_ads,
)
from internal.core.tools.builtin_tools.providers.fetchgrid.fetchgrid_instagram import (
    FetchGridInstagramArgsSchema,
)
from internal.core.tools.builtin_tools.providers.fetchgrid.fetchgrid_social_ads import (
    FetchGridSocialAdsArgsSchema,
)
from internal.exception import FailException


def _mock_response(payload, status_code: int = 200, text: str = ""):
    resp = MagicMock(spec=requests.Response)
    resp.status_code = status_code
    resp.text = text or (json.dumps(payload) if payload is not None else "")
    if payload is None:
        resp.json.side_effect = ValueError("invalid json")
    else:
        resp.json.return_value = payload
    if status_code >= 400:
        resp.raise_for_status.side_effect = requests.HTTPError(f"HTTP {status_code}", response=resp)
    else:
        resp.raise_for_status.return_value = None
    return resp


def test_factories_expose_expected_args_schemas():
    assert fetchgrid_instagram.args_schema is FetchGridInstagramArgsSchema
    assert fetchgrid_social_ads.args_schema is FetchGridSocialAdsArgsSchema


def test_instagram_routes_actions_and_strips_leading_at(monkeypatch):
    monkeypatch.setenv("FETCHGRID_API_KEY", "fg_test_secret_999")
    monkeypatch.delenv("FETCHGRID_API_BASE", raising=False)
    fake_resp = _mock_response({"ok": True, "data": {"username": "nike", "country": "United States"}})

    with patch(
        "internal.core.tools.builtin_tools.providers.fetchgrid.fetchgrid_shared.safe_request",
        return_value=fake_resp,
    ) as mock_req:
        output = fetchgrid_instagram(action="about").invoke({"target": "@nike"})

    parsed = json.loads(output)
    assert parsed["data"]["username"] == "nike"
    args, kwargs = mock_req.call_args
    assert args == ("POST", "https://api.fetchgrid.cc/v1/instagram/about")
    assert kwargs["json"] == {"username": "nike"}
    assert kwargs["headers"]["Authorization"] == "Bearer fg_test_secret_999"


def test_instagram_search_reels_and_extra_json(monkeypatch):
    monkeypatch.setenv("FETCHGRID_API_KEY", "fg_test_secret_999")
    fake_resp = _mock_response({"ok": True, "items": [{"code": "C9abc", "save_count": 412}]})

    with patch(
        "internal.core.tools.builtin_tools.providers.fetchgrid.fetchgrid_shared.safe_request",
        return_value=fake_resp,
    ) as mock_req:
        out = fetchgrid_instagram().invoke(
            {"action": "search_reels", "target": "skincare routine", "extra_json": '{"limit": 10}'}
        )

    assert json.loads(out)["items"][0]["save_count"] == 412
    assert mock_req.call_args.args == ("POST", "https://api.fetchgrid.cc/v1/instagram/search-reels")
    assert mock_req.call_args.kwargs["json"] == {"limit": 10, "query": "skincare routine"}


def test_instagram_rejects_missing_key_and_bad_extra_json(monkeypatch):
    monkeypatch.delenv("FETCHGRID_API_KEY", raising=False)
    with pytest.raises(FailException, match="FETCHGRID_API_KEY"):
        fetchgrid_instagram().invoke({"action": "profile", "target": "nike"})

    monkeypatch.setenv("FETCHGRID_API_KEY", "fg_test_secret_999")
    with pytest.raises(FailException, match="extra_json"):
        fetchgrid_instagram().invoke({"action": "profile", "target": "nike", "extra_json": "[1,2]"})


def test_social_ads_routes_and_redacts_secret_on_error(monkeypatch):
    secret = "fg_super_secret_token"
    monkeypatch.setenv("FETCHGRID_API_KEY", secret)
    err_resp = _mock_response({"message": f"invalid token {secret}"}, status_code=401)

    with patch(
        "internal.core.tools.builtin_tools.providers.fetchgrid.fetchgrid_shared.safe_request",
        return_value=err_resp,
    ):
        with pytest.raises(FailException) as exc_info:
            fetchgrid_social_ads().invoke({"source": "meta_ads_search", "query": "shopify"})
        assert secret not in str(exc_info.value)
        assert "[REDACTED]" in str(exc_info.value)
