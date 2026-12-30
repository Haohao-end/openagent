"""Offline unit tests for the optional EveryInfra built-in provider."""

from __future__ import annotations

import json
import os
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest
import requests

from internal.core.tools.builtin_tools.providers.everyinfra import (
    everyinfra_catalog,
    everyinfra_search,
    everyinfra_social_data,
)
from internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_catalog import (
    EveryInfraCatalogArgsSchema,
)
from internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_search import (
    EveryInfraSearchArgsSchema,
)
from internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_social_data import (
    EveryInfraSocialDataArgsSchema,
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
    assert everyinfra_search.args_schema is EveryInfraSearchArgsSchema
    assert everyinfra_social_data.args_schema is EveryInfraSocialDataArgsSchema
    assert everyinfra_catalog.args_schema is EveryInfraCatalogArgsSchema


def test_search_sends_query_payload_and_auth_header(monkeypatch):
    monkeypatch.setenv("EVERYINFRA_API_KEY", "ei_test_secret_123")
    monkeypatch.delenv("EVERYINFRA_API_BASE", raising=False)
    fake_resp = _mock_response({"results": [{"title": "Example", "url": "https://example.com"}]})

    with patch(
        "internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_shared.safe_request",
        return_value=fake_resp,
    ) as mock_req:
        output = everyinfra_search(tool="web", num=3).invoke({"query": "openagent"})

    parsed = json.loads(output)
    assert parsed["results"][0]["title"] == "Example"
    args, kwargs = mock_req.call_args
    assert args == ("POST", "https://api.everyinfra.com/api/v1/search")
    assert kwargs["json"] == {"tool": "web", "q": "openagent", "num": 3}
    assert kwargs["headers"]["Authorization"] == "Bearer ei_test_secret_123"


def test_search_maps_url_tools_and_harvest_payload(monkeypatch):
    monkeypatch.setenv("EVERYINFRA_API_KEY", "ei_test_secret_123")
    fake_resp = _mock_response({"markdown": "# Hello"})

    with patch(
        "internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_shared.safe_request",
        return_value=fake_resp,
    ) as mock_req:
        everyinfra_search().invoke({"query": "https://example.com/page", "tool": "read"})
        assert mock_req.call_args.kwargs["json"] == {"tool": "read", "url": "https://example.com/page"}

        everyinfra_search().invoke({"query": "example.com", "tool": "harvest", "num": 99})
        assert mock_req.call_args.kwargs["json"] == {"tool": "harvest", "target": "example.com", "num": 20}


def test_social_data_validates_params_and_sends_idempotency_key(monkeypatch):
    monkeypatch.setenv("EVERYINFRA_API_KEY", "ei_test_secret_123")
    fake_resp = _mock_response({"platform": "youtube", "data": {"transcript": "hello"}})

    with patch(
        "internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_shared.safe_request",
        return_value=fake_resp,
    ) as mock_req:
        output = everyinfra_social_data().invoke(
            {
                "platform": "youtube",
                "action": "transcript",
                "params_json": '{"video_id": "abc123"}',
            }
        )

    assert json.loads(output)["data"]["transcript"] == "hello"
    args, kwargs = mock_req.call_args
    assert args == ("POST", "https://api.everyinfra.com/api/v1/social")
    assert kwargs["json"] == {
        "platform": "youtube",
        "action": "transcript",
        "params": {"video_id": "abc123"},
    }
    assert kwargs["headers"].get("Idempotency-Key")


def test_social_data_rejects_malformed_params_json_before_network(monkeypatch):
    monkeypatch.setenv("EVERYINFRA_API_KEY", "ei_test_secret_123")
    with patch(
        "internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_shared.safe_request",
    ) as mock_req:
        with pytest.raises(FailException, match="params_json"):
            everyinfra_social_data().invoke(
                {"platform": "youtube", "action": "transcript", "params_json": "[1, 2]"}
            )
        mock_req.assert_not_called()


def test_catalog_works_without_api_key_and_filters_live_schema(monkeypatch):
    monkeypatch.delenv("EVERYINFRA_API_KEY", raising=False)
    live_payload = {
        "no_key": "https://everyinfra.com/en/prepaid",
        "platforms": ["academic_data", "apple_maps", "youtube"],
        "capabilities": [
            {
                "platform": "academic_data",
                "action": "paper_search",
                "action_label": "论文搜索",
                "category": "knowledge",
                "required_params": [],
                "price_usd": 0.009597,
                "mode": "sync",
                "available": True,
            },
            {
                "platform": "apple_maps",
                "action": "search",
                "action_label": "地点搜索",
                "category": "maps",
                "required_params": ["query"],
                "price_usd": 0.000556,
                "mode": "sync",
                "available": True,
            },
            {
                "platform": "youtube",
                "action": "search",
                "action_label": "关键词搜索",
                "category": "video",
                "required_params": ["keyword"],
                "price_usd": 0.000778,
                "mode": "sync",
                "available": True,
            },
            {
                "platform": "youtube",
                "action": "transcript",
                "action_label": "视频字幕",
                "category": "video",
                "required_params": ["video_id"],
                "price_usd": 0.000556,
                "mode": "sync",
                "available": True,
            },
        ],
        "categories": [
            {"key": "knowledge", "name": "Knowledge & data", "platforms": 1, "capabilities": 1},
            {"key": "maps", "name": "Maps & local", "platforms": 1, "capabilities": 1},
            {"key": "ai_seo", "name": "SEO / GEO", "platforms": 1, "capabilities": 1},
            {"key": "video", "name": "Video & music", "platforms": 1, "capabilities": 2},
        ],
        "platform_categories": {
            "academic_data": ["knowledge"],
            "apple_maps": ["maps", "ai_seo", "ai_seo.local"],
            "youtube": ["video"],
        },
    }
    fake_resp = _mock_response(live_payload)

    with patch(
        "internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_shared.safe_request",
        return_value=fake_resp,
    ) as mock_req:
        # 1. Platform slug + category match
        by_platform = json.loads(
            everyinfra_catalog().invoke({"keyword": "youtube", "category": "video", "limit": 10})
        )
        # 2. Action keyword match (not in platform slug) narrows matched_capabilities
        by_action = json.loads(
            everyinfra_catalog().invoke({"keyword": "transcript", "limit": 10})
        )
        # 3. Secondary category from platform_categories
        by_multi_cat = json.loads(
            everyinfra_catalog().invoke({"category": "ai_seo", "limit": 10})
        )
        # 4. Localized action_label match
        by_label = json.loads(
            everyinfra_catalog().invoke({"keyword": "论文搜索", "limit": 10})
        )
        # 5. Unfiltered browse stays compact (omits matched_capabilities)
        browse = json.loads(everyinfra_catalog().invoke({"limit": 10}))

    assert "Authorization" not in mock_req.call_args.kwargs["headers"]

    assert by_platform["total_platforms"] == 3
    assert by_platform["total_capabilities"] == 4
    assert by_platform["returned"] == 1
    assert by_platform["available_categories"] == ["knowledge", "maps", "ai_seo", "video"]
    yt = by_platform["platforms"][0]
    assert yt["platform"] == "youtube"
    assert yt["category"] == "video"
    assert yt["actions"] == ["search", "transcript"]
    assert yt["capability_count"] == 2
    assert len(yt["matched_capabilities"]) == 2

    assert by_action["returned"] == 1
    assert by_action["platforms"][0]["platform"] == "youtube"
    assert by_action["platforms"][0]["actions"] == ["transcript"]
    assert by_action["platforms"][0]["capability_count"] == 2
    assert by_action["platforms"][0]["matched_capabilities"] == [
        {
            "action": "transcript",
            "action_label": "视频字幕",
            "required_params": ["video_id"],
            "price_usd": 0.000556,
            "mode": "sync",
        }
    ]

    assert by_multi_cat["returned"] == 1
    assert by_multi_cat["platforms"][0]["platform"] == "apple_maps"
    assert by_multi_cat["platforms"][0]["categories"] == ["maps", "ai_seo", "ai_seo.local"]

    assert by_label["returned"] == 1
    assert by_label["platforms"][0]["platform"] == "academic_data"
    assert by_label["platforms"][0]["matched_capabilities"][0]["action"] == "paper_search"

    assert browse["returned"] == 3
    assert all("matched_capabilities" not in p for p in browse["platforms"])


def test_catalog_supports_legacy_dict_platform_entries(monkeypatch):
    monkeypatch.delenv("EVERYINFRA_API_KEY", raising=False)
    fake_resp = _mock_response(
        {
            "platforms": [
                {"platform": "youtube", "category": "video", "actions": ["transcript"]},
                {"platform": "amazon", "category": "ecommerce", "actions": ["search"]},
            ]
        }
    )

    with patch(
        "internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_shared.safe_request",
        return_value=fake_resp,
    ) as mock_req:
        output = everyinfra_catalog().invoke({"keyword": "youtube", "category": "video", "limit": 10})

    data = json.loads(output)
    assert data["total_platforms"] == 2
    assert data["total_capabilities"] == 2
    assert data["returned"] == 1
    assert data["platforms"][0]["platform"] == "youtube"
    assert data["platforms"][0]["actions"] == ["transcript"]
    assert "Authorization" not in mock_req.call_args.kwargs["headers"]


def test_missing_api_key_raises_clean_error_only_on_authenticated_call(monkeypatch):
    monkeypatch.delenv("EVERYINFRA_API_KEY", raising=False)
    with patch(
        "internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_shared.safe_request",
    ) as mock_req:
        with pytest.raises(FailException, match="EVERYINFRA_API_KEY"):
            everyinfra_search().invoke({"query": "test"})
        mock_req.assert_not_called()


def test_http_errors_redact_api_key_from_message(monkeypatch):
    secret = "ei_live_super_secret_token_999"
    monkeypatch.setenv("EVERYINFRA_API_KEY", secret)
    fake_resp = _mock_response({"error": {"message": f"invalid key {secret}"}}, status_code=401)

    with patch(
        "internal.core.tools.builtin_tools.providers.everyinfra.everyinfra_shared.safe_request",
        return_value=fake_resp,
    ):
        with pytest.raises(FailException) as exc_info:
            everyinfra_search().invoke({"query": "test"})

    assert secret not in str(exc_info.value)
    assert "[REDACTED]" in str(exc_info.value)


def test_provider_registered_in_builtin_provider_manager_and_icon_valid():
    from internal.core.tools.builtin_tools.providers.builtin_provider_manager import (
        BuiltinProviderManager,
    )

    manager = BuiltinProviderManager()
    provider = manager.get_provider("everyinfra")
    assert provider is not None
    assert provider.provider_entity.category == "search"
    assert provider.provider_entity.icon == "icon.svg"
    assert [t.name for t in provider.get_tool_entities()] == [
        "everyinfra_search",
        "everyinfra_social_data",
        "everyinfra_catalog",
    ]
    assert provider.get_tool("everyinfra_search") is everyinfra_search
    assert provider.get_tool("everyinfra_social_data") is everyinfra_social_data
    assert provider.get_tool("everyinfra_catalog") is everyinfra_catalog

    icon_path = (
        Path(os.path.dirname(__file__)).parents[3]
        / "internal/core/tools/builtin_tools/providers/everyinfra/_asset/icon.svg"
    )
    assert icon_path.is_file()
    assert icon_path.read_bytes().startswith(b"<svg")
