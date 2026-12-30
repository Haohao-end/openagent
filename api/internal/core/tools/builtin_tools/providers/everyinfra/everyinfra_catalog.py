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


def _normalize_categories(raw: Any) -> list[str]:
    if isinstance(raw, str):
        val = raw.strip()
        return [val] if val else []
    if isinstance(raw, list):
        out: list[str] = []
        seen: set[str] = set()
        for item in raw:
            if not isinstance(item, str):
                continue
            val = item.strip()
            low = val.lower()
            if val and low not in seen:
                seen.add(low)
                out.append(val)
        return out
    return []


def _merge_unique(values: list[str]) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    for raw in values:
        val = str(raw or "").strip()
        low = val.lower()
        if val and low not in seen:
            seen.add(low)
            out.append(val)
    return out


def _compact_capability(cap: dict[str, Any]) -> dict[str, Any]:
    summary: dict[str, Any] = {
        "action": str(cap.get("action") or "").strip(),
    }
    action_label = str(cap.get("action_label") or "").strip()
    if action_label:
        summary["action_label"] = action_label
    req_params = cap.get("required_params")
    if isinstance(req_params, list):
        summary["required_params"] = [str(p) for p in req_params]
    if cap.get("price_usd") is not None:
        summary["price_usd"] = cap["price_usd"]
    if cap.get("mode"):
        summary["mode"] = str(cap["mode"])
    return summary


def _normalize_catalog_entries(payload: Any) -> tuple[list[dict[str, Any]], int, list[str]]:
    if not isinstance(payload, dict):
        return [], 0, []

    raw_capabilities = payload.get("capabilities")
    caps_by_platform: dict[str, list[dict[str, Any]]] = {}
    capability_count_from_list = 0
    if isinstance(raw_capabilities, list):
        for cap in raw_capabilities:
            if not isinstance(cap, dict):
                continue
            capability_count_from_list += 1
            plat = str(cap.get("platform") or "").strip()
            if plat:
                caps_by_platform.setdefault(plat, []).append(cap)

    raw_pcat = payload.get("platform_categories")
    platform_categories: dict[str, list[str]] = {}
    if isinstance(raw_pcat, dict):
        for slug, cats in raw_pcat.items():
            key = str(slug or "").strip()
            if key:
                platform_categories[key] = _normalize_categories(cats)

    raw_categories = payload.get("categories")
    available_categories: list[str] = []
    if isinstance(raw_categories, list):
        for cat_obj in raw_categories:
            if isinstance(cat_obj, dict) and cat_obj.get("key"):
                available_categories.append(str(cat_obj["key"]).strip())
            elif isinstance(cat_obj, str) and cat_obj.strip():
                available_categories.append(cat_obj.strip())
    available_categories = _merge_unique(available_categories)

    raw_platforms = payload.get("platforms", [])
    platform_items: list[Any]
    if isinstance(raw_platforms, dict):
        platform_items = [
            {"platform": str(k), **(v if isinstance(v, dict) else {"value": v})}
            for k, v in raw_platforms.items()
        ]
    elif isinstance(raw_platforms, list):
        platform_items = list(raw_platforms)
    else:
        platform_items = []

    records: list[dict[str, Any]] = []
    seen_slugs: set[str] = set()

    for entry in platform_items:
        if isinstance(entry, str):
            slug = entry.strip()
            if not slug or slug in seen_slugs:
                continue
            seen_slugs.add(slug)
            caps = caps_by_platform.get(slug, [])
            cats = _merge_unique(
                platform_categories.get(slug, [])
                + [str(c.get("category") or "") for c in caps]
            )
            actions = _merge_unique([str(c.get("action") or "") for c in caps])
            records.append(
                {
                    "platform": slug,
                    "category": cats[0] if cats else "",
                    "categories": cats,
                    "actions": actions,
                    "capabilities": caps,
                    "raw_entry": None,
                }
            )
        elif isinstance(entry, dict):
            slug = str(entry.get("platform") or entry.get("slug") or entry.get("name") or "").strip()
            if slug:
                if slug in seen_slugs:
                    continue
                seen_slugs.add(slug)
            caps = caps_by_platform.get(slug, []) if slug else []
            raw_actions = entry.get("actions")
            dict_actions: list[str] = []
            if isinstance(raw_actions, list):
                for act in raw_actions:
                    if isinstance(act, str):
                        dict_actions.append(act)
                    elif isinstance(act, dict) and act.get("action"):
                        dict_actions.append(str(act["action"]))
            cats = _merge_unique(
                _normalize_categories(entry.get("categories"))
                + _normalize_categories(entry.get("category"))
                + (platform_categories.get(slug, []) if slug else [])
                + [str(c.get("category") or "") for c in caps]
            )
            actions = _merge_unique(dict_actions + [str(c.get("action") or "") for c in caps])
            records.append(
                {
                    "platform": slug,
                    "category": cats[0] if cats else "",
                    "categories": cats,
                    "actions": actions,
                    "capabilities": caps,
                    "raw_entry": entry,
                }
            )

    # Also include any platforms that appeared in capabilities even if absent from platforms list.
    for slug, caps in caps_by_platform.items():
        if slug in seen_slugs:
            continue
        seen_slugs.add(slug)
        cats = _merge_unique(
            platform_categories.get(slug, [])
            + [str(c.get("category") or "") for c in caps]
        )
        actions = _merge_unique([str(c.get("action") or "") for c in caps])
        records.append(
            {
                "platform": slug,
                "category": cats[0] if cats else "",
                "categories": cats,
                "actions": actions,
                "capabilities": caps,
                "raw_entry": None,
            }
        )

    total_capabilities = (
        capability_count_from_list
        if capability_count_from_list > 0
        else sum(len(r["actions"]) for r in records)
    )
    return records, total_capabilities, available_categories


def _filter_catalog(payload: Any, keyword: str, category: str, limit: int) -> dict[str, Any]:
    kw = str(keyword or "").strip().lower()
    cat = str(category or "").strip().lower()
    max_items = _clamp_limit(limit)

    records, total_capabilities, available_categories = _normalize_catalog_entries(payload)

    matched: list[dict[str, Any]] = []
    for record in records:
        cat_pool = {c.lower() for c in record["categories"]}
        if cat and cat not in cat_pool:
            continue

        platform_hit = False
        cap_hits: list[dict[str, Any]] = []
        action_hits: list[str] = []
        if kw:
            platform_hit = kw in record["platform"].lower() or any(
                kw in c.lower() for c in record["categories"]
            )
            cap_hits = [
                c
                for c in record["capabilities"]
                if kw in str(c.get("action") or "").lower()
                or kw in str(c.get("action_label") or "").lower()
            ]
            action_hits = [a for a in record["actions"] if kw in a.lower()]
            raw_hit = record["raw_entry"] is not None and kw in str(record["raw_entry"]).lower()
            if not (platform_hit or cap_hits or action_hits or raw_hit):
                continue

        if kw and not platform_hit and (cap_hits or action_hits):
            returned_actions = _merge_unique(
                [str(c.get("action") or "") for c in cap_hits] + action_hits
            )
        else:
            returned_actions = record["actions"]

        out_entry: dict[str, Any] = {
            "platform": record["platform"],
            "category": record["category"],
            "categories": record["categories"],
            "capability_count": len(record["capabilities"]) if record["capabilities"] else len(record["actions"]),
            "actions": returned_actions,
        }
        if kw and record["capabilities"]:
            selected_caps = cap_hits if cap_hits else record["capabilities"]
            out_entry["matched_capabilities"] = [_compact_capability(c) for c in selected_caps[:15]]

        matched.append(out_entry)
        if len(matched) >= max_items:
            break

    result: dict[str, Any] = {
        "total_platforms": len(records),
        "total_capabilities": total_capabilities,
        "returned": len(matched),
        "filters": {"keyword": kw, "category": cat},
        "platforms": matched,
    }
    if available_categories:
        result["available_categories"] = available_categories
    return result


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
            "查询 EveryInfra 实时公开能力目录（截至 2026-12-28 覆盖 176 平台 / 1,826 能力），按关键词或分类查找确切的 platform 与 action 名称。"
            "只读免密钥调用，适合在调用 everyinfra_social_data 前确认参数。"
        ),
        func=lambda keyword="", category="", limit=None: _run_catalog(
            keyword=keyword,
            category=category,
            limit=default_limit if limit is None else limit,
        ),
        args_schema=EveryInfraCatalogArgsSchema,
    )
