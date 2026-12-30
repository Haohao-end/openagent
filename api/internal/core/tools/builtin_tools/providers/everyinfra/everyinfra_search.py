"""EveryInfra unified AI search tool (POST /api/v1/search)."""

from __future__ import annotations

from typing import Any

from langchain_core.tools import StructuredTool
from pydantic import BaseModel, Field

from internal.exception import FailException
from internal.lib.helper import add_attribute
from .everyinfra_shared import format_json_output, request_everyinfra_json

_DEFAULT_TOOL = "web"
_DEFAULT_NUM = 5
_MAX_NUM = 20
_ALLOWED_TOOLS = {
    "web",
    "news",
    "deep",
    "read",
    "map",
    "crawl",
    "scholar",
    "shopping",
    "media",
    "places",
    "forum",
    "semantic",
    "similar",
    "lens",
    "suggest",
    "crosscheck",
    "harvest",
}
_URL_TOOLS = {"read", "map", "crawl", "lens", "similar"}
_NO_NUM_TOOLS = {"read", "suggest"}


class EveryInfraSearchArgsSchema(BaseModel):
    """EveryInfra AI 搜索工具参数描述。"""

    query: str = Field(description="搜索关键词、研究问题，或当 tool 为 read/map/crawl/similar/lens 时传入目标 URL")
    tool: str | None = Field(
        default=None,
        description="搜索工具类型，支持 web/news/deep/read/map/crawl/scholar/shopping/forum/places/semantic 等 17 种工具",
    )
    num: int | None = Field(default=None, description="返回结果条数（1-20，默认使用节点配置值或 5）")


def _clamp_num(value: Any) -> int:
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return _DEFAULT_NUM
    return max(1, min(parsed, _MAX_NUM))


def _build_search_payload(query: str, tool: str, num: int) -> dict[str, Any]:
    cleaned_query = str(query or "").strip()
    if not cleaned_query:
        raise FailException("EveryInfra 搜索失败：缺少 query 参数")

    cleaned_tool = str(tool or _DEFAULT_TOOL).strip().lower()
    if cleaned_tool not in _ALLOWED_TOOLS:
        raise FailException(f"EveryInfra 搜索失败：不支持的 tool '{cleaned_tool}'")

    clamped_num = _clamp_num(num)
    if cleaned_tool in _URL_TOOLS:
        payload: dict[str, Any] = {"tool": cleaned_tool, "url": cleaned_query}
    elif cleaned_tool == "harvest":
        payload = {"tool": cleaned_tool, "target": cleaned_query}
    else:
        payload = {"tool": cleaned_tool, "q": cleaned_query}

    if cleaned_tool not in _NO_NUM_TOOLS:
        payload["num"] = clamped_num
    return payload


def _run_search(query: str, tool: str = _DEFAULT_TOOL, num: int = _DEFAULT_NUM) -> str:
    payload = _build_search_payload(query=query, tool=tool, num=num)
    result = request_everyinfra_json("POST", "/api/v1/search", json_body=payload, require_auth=True)
    return format_json_output(result)


@add_attribute("args_schema", EveryInfraSearchArgsSchema)
def everyinfra_search(**kwargs: Any) -> StructuredTool:
    """EveryInfra 统一 AI 搜索与网页读取工具。"""
    default_tool = str(kwargs.get("tool") or _DEFAULT_TOOL).strip().lower() or _DEFAULT_TOOL
    default_num = _clamp_num(kwargs.get("num", _DEFAULT_NUM))

    return StructuredTool.from_function(
        name="everyinfra_search",
        description=(
            "使用 EveryInfra 17 项 AI 搜索工具执行网页搜索、新闻检索、深度研究、网页正文读取(read)、"
            "站点地图(map)与抓取(crawl)。需要配置 EVERYINFRA_API_KEY。"
        ),
        func=lambda query, tool=None, num=None: _run_search(
            query=query,
            tool=tool or default_tool,
            num=default_num if num is None else num,
        ),
        args_schema=EveryInfraSearchArgsSchema,
    )
