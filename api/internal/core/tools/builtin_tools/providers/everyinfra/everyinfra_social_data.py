"""EveryInfra structured public platform data tool (POST /api/v1/social)."""

from __future__ import annotations

import json
from typing import Any

from langchain_core.tools import StructuredTool
from pydantic import BaseModel, Field

from internal.exception import FailException
from internal.lib.helper import add_attribute
from .everyinfra_shared import format_json_output, request_everyinfra_json


class EveryInfraSocialDataArgsSchema(BaseModel):
    """EveryInfra 公开平台数据查询参数描述。"""

    platform: str | None = Field(
        default=None,
        description="平台 slug，如 youtube、tiktok、xiaohongshu、amazon、reddit、twitter、linkedin（可用 everyinfra_catalog 查询）",
    )
    action: str | None = Field(
        default=None,
        description="平台下的具体动作，如 transcript、search、profile、comments、product_search",
    )
    params_json: str = Field(
        default="{}",
        description='JSON 对象字符串，传递该动作所需参数，例如 {"keyword": "ai agents"}',
    )


def _parse_params_json(raw: str) -> dict[str, Any]:
    text = str(raw or "").strip()
    if not text:
        return {}
    try:
        parsed = json.loads(text)
    except json.JSONDecodeError as exc:
        raise FailException(f"EveryInfra 参数错误：params_json 不是合法 JSON ({exc.msg})") from exc
    if not isinstance(parsed, dict):
        raise FailException("EveryInfra 参数错误：params_json 必须是 JSON 对象")
    return parsed


def _run_social_data(platform: str, action: str, params_json: str = "{}") -> str:
    cleaned_platform = str(platform or "").strip()
    cleaned_action = str(action or "").strip()
    if not cleaned_platform or not cleaned_action:
        raise FailException("EveryInfra 数据查询失败：platform 与 action 均为必填")

    params = _parse_params_json(params_json)
    payload: dict[str, Any] = {
        "platform": cleaned_platform,
        "action": cleaned_action,
        "params": params,
    }
    result = request_everyinfra_json(
        "POST",
        "/api/v1/social",
        json_body=payload,
        require_auth=True,
        idempotent=True,
    )
    return format_json_output(result)


@add_attribute("args_schema", EveryInfraSocialDataArgsSchema)
def everyinfra_social_data(**kwargs: Any) -> StructuredTool:
    """EveryInfra 结构化公开数据 API 工具（截至 2026-12-28 覆盖 176 平台 / 1,826 能力）。"""
    default_platform = str(kwargs.get("platform") or "").strip()
    default_action = str(kwargs.get("action") or "").strip()

    return StructuredTool.from_function(
        name="everyinfra_social_data",
        description=(
            "调用 EveryInfra 结构化公开数据 API（截至 2026-12-28 覆盖 176 平台 / 1,826 能力，含社媒、电商、按平台垂直视频字幕与 SEO / GEO）。"
            "传入 platform、action 与 params_json，同步调用失败不收费。需要配置 EVERYINFRA_API_KEY。"
        ),
        func=lambda platform=None, action=None, params_json="{}": _run_social_data(
            platform=platform or default_platform,
            action=action or default_action,
            params_json=params_json,
        ),
        args_schema=EveryInfraSocialDataArgsSchema,
    )
