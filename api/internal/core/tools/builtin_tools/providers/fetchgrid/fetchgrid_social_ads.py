"""FetchGrid Meta Ad Library, LinkedIn, and Facebook public intelligence tool."""

from __future__ import annotations

import json
from typing import Any

from langchain_core.tools import StructuredTool
from pydantic import BaseModel, Field

from internal.exception import FailException
from internal.lib.helper import add_attribute
from .fetchgrid_shared import format_json_output, request_fetchgrid_json

_ADS_ROUTES: dict[str, tuple[str, str]] = {
    "meta_ads_search": ("/v1/ads/meta/search", "query"),
    "meta_page_ads": ("/v1/ads/meta/page-ads", "pageId"),
    "linkedin_company": ("/v1/linkedin/company", "companySlug"),
    "linkedin_profile": ("/v1/linkedin/profile", "username"),
    "facebook_page": ("/v1/facebook/page", "pageUrl"),
}


class FetchGridSocialAdsArgsSchema(BaseModel):
    """FetchGrid Meta 广告库与 LinkedIn/Facebook 公开数据查询参数。"""

    source: str = Field(
        default="meta_ads_search",
        description="数据源动作：meta_ads_search、meta_page_ads、linkedin_company、linkedin_profile、facebook_page",
    )
    query: str = Field(
        description="检索词或标识：广告品牌词、Meta pageId、LinkedIn 公司 slug（如 openai）、个人 handle 或 Facebook 主页 URL",
    )
    extra_json: str = Field(
        default="{}",
        description='可选附加参数 JSON 字符串，例如 {"country": "US"}',
    )


def _run_social_ads(source: str = "meta_ads_search", query: str = "", extra_json: str = "{}") -> str:
    clean_source = str(source or "meta_ads_search").strip().lower()
    if clean_source not in _ADS_ROUTES:
        allowed = ", ".join(sorted(_ADS_ROUTES))
        raise FailException(f"FetchGrid 不支持的 source '{clean_source}'，可选值：{allowed}")

    clean_query = str(query or "").strip()
    if not clean_query:
        raise FailException("FetchGrid 查询失败：query 不能为空")

    text = str(extra_json or "").strip()
    payload: dict[str, Any] = {}
    if text:
        try:
            parsed = json.loads(text)
        except json.JSONDecodeError as exc:
            raise FailException(f"FetchGrid 参数错误：extra_json 不是合法 JSON ({exc.msg})") from exc
        if not isinstance(parsed, dict):
            raise FailException("FetchGrid 参数错误：extra_json 必须是 JSON 对象")
        payload.update(parsed)

    route, primary_key = _ADS_ROUTES[clean_source]
    payload.setdefault(primary_key, clean_query)
    result = request_fetchgrid_json("POST", route, json_body=payload, require_auth=True)
    return format_json_output(result)


@add_attribute("args_schema", FetchGridSocialAdsArgsSchema)
def fetchgrid_social_ads(**kwargs: Any) -> StructuredTool:
    """FetchGrid Meta 广告库、LinkedIn 与 Facebook 公开情报工具。"""
    default_source = str(kwargs.get("source") or "meta_ads_search").strip().lower() or "meta_ads_search"

    return StructuredTool.from_function(
        name="fetchgrid_social_ads",
        description=(
            "检索 Meta Ad Library 在投广告（meta_ads_search / meta_page_ads）、LinkedIn 公司与个人公开主页、"
            "以及 Facebook 公共主页资料与商务联系方式。失败请求零计费，需要配置 FETCHGRID_API_KEY。"
        ),
        func=lambda source=None, query="", extra_json="{}": _run_social_ads(
            source=source or default_source,
            query=query,
            extra_json=extra_json,
        ),
        args_schema=FetchGridSocialAdsArgsSchema,
    )
