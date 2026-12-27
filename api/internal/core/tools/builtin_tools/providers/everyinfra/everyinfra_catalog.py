"""EveryInfra live catalog discovery tool (GET /api/v1/social/catalog?compact=1)."""

from __future__ import annotations

from typing import Any

from langchain_core.tools import StructuredTool
from pydantic import BaseModel, Field

from internal.lib.helper import add_attribute
from .everyinfra_shared import format_json_output, request_everyinfra_json

_DEFAULT_LIMIT = 25
_MAX_LIMIT = 50


class EveryInfraCatalogArgsSchema(BaseModel):
    """EveryInfra 实时能力目录查询参数描述。"""

    keyword: str = Field(default="", description="按平台名称、slug 或动作名过滤（可选）")
    category: str = Field(default="", description="按分类过滤，如 social、ecommerce、video、ai_seo（可选）")
    limit: int | None = Field(default=None, description="最多返回的平台条目数（1-50，默认使用节点配置值或 25）")


def _clamp_limit(value: Any) -> int:
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return _DEFAULT_LIMIT
    return max(1, min(parsed, _MAX_LIMIT))


def _filter_catalog(payload: Any, keyword: str, category: str, limit: int) -> dict[str, Any]:
    kw = str(keyword or "").strip().lower()
    cat = str(category or "").strip().lower()
    max_items = _clamp_limit(limit)

    platforms = payload.get("platforms", []) if isinstance(payload, dict) else []
    if isinstance(platforms, dict):
        items = [{"platform": k, **(v if isinstance(v, dict) else {"value": v})} for k, v in platforms.items()]
    elif isinstance(platforms, list):
        items = list(platforms)
    else:
        items = []

    matched: list[Any] = []
    for entry in items:
        if not isinstance(entry, dict):
            continue
        entry_cat = str(entry.get("category") or "").lower()
        if cat and entry_cat != cat:
            continue
        if kw and kw not in str(entry).lower():
            continue
        matched.append(entry)
        if len(matched) >= max_items:
            break

    return {
        "total_platforms": len(items),
        "returned": len(matched),
        "filters": {"keyword": kw, "category": cat},
        "platforms": matched,
    }


def _run_catalog(keyword: str = "", category: str = "", limit: int = _DEFAULT_LIMIT) -> str:
    payload = request_everyinfra_json(
        "GET",
        "/api/v1/social/catalog",
        params={"compact": "1"},
        require_auth=False,
    )
    filtered = _filter_catalog(payload, keyword=keyword, category=category, limit=limit)
    return format_json_output(filtered)


@add_attribute("args_schema", EveryInfraCatalogArgsSchema)
def everyinfra_catalog(**kwargs: Any) -> StructuredTool:
    """EveryInfra 实时能力目录发现工具（无需密钥即可查询可用平台与动作）。"""
    default_limit = _clamp_limit(kwargs.get("limit", _DEFAULT_LIMIT))

    return StructuredTool.from_function(
        name="everyinfra_catalog",
        description=(
            "查询 EveryInfra 实时公开能力目录（176 平台 / 1,821 能力），按关键词或分类查找确切的 platform 与 action 名称。"
            "只读免密钥调用，适合在调用 everyinfra_social_data 前确认参数。"
        ),
        func=lambda keyword="", category="", limit=None: _run_catalog(
            keyword=keyword,
            category=category,
            limit=default_limit if limit is None else limit,
        ),
        args_schema=EveryInfraCatalogArgsSchema,
    )
