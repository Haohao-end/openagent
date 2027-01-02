"""FetchGrid Instagram creator, Reels save_count, and account country intelligence tool."""

from __future__ import annotations

import json
from typing import Any

from langchain_core.tools import StructuredTool
from pydantic import BaseModel, Field

from internal.exception import FailException
from internal.lib.helper import add_attribute
from .fetchgrid_shared import format_json_output, request_fetchgrid_json

_ACTION_ROUTES: dict[str, tuple[str, str]] = {
    "profile": ("/v1/instagram/profile", "username"),
    "reels": ("/v1/instagram/reels", "username"),
    "posts": ("/v1/instagram/posts", "username"),
    "about": ("/v1/instagram/about", "username"),
    "post": ("/v1/instagram/post", "code"),
    "comments": ("/v1/instagram/post-comments", "code"),
    "search_reels": ("/v1/instagram/search-reels", "query"),
    "search_users": ("/v1/instagram/search-users", "query"),
    "hashtag": ("/v1/instagram/hashtag", "hashtag"),
    "followers": ("/v1/instagram/followers", "username"),
    "similar_creators": ("/v1/instagram/similar-creators", "username"),
    "tagged_posts": ("/v1/instagram/tagged-posts", "username"),
}


class FetchGridInstagramArgsSchema(BaseModel):
    """FetchGrid Instagram 公开数据查询参数。"""

    action: str = Field(
        default="profile",
        description=(
            "查询动作：profile（主页与公开商务邮箱）、reels（Reels 播放量与收藏数 save_count）、"
            "about（账号真实所属国家/地区与曾用名）、posts、post、comments、search_reels、"
            "search_users、hashtag、followers、similar_creators、tagged_posts"
        ),
    )
    target: str = Field(
        description="目标参数：按 action 传入 Instagram 用户名（如 nike）、作品 shortcode/URL、搜索关键词或话题名",
    )
    extra_json: str = Field(
        default="{}",
        description='可选附加参数 JSON 字符串，例如 {"cursor": "..."}',
    )


def _parse_extra_json(raw: str) -> dict[str, Any]:
    text = str(raw or "").strip()
    if not text:
        return {}
    try:
        parsed = json.loads(text)
    except json.JSONDecodeError as exc:
        raise FailException(f"FetchGrid 参数错误：extra_json 不是合法 JSON ({exc.msg})") from exc
    if not isinstance(parsed, dict):
        raise FailException("FetchGrid 参数错误：extra_json 必须是 JSON 对象")
    return parsed


def _run_instagram(action: str = "profile", target: str = "", extra_json: str = "{}") -> str:
    clean_action = str(action or "profile").strip().lower()
    if clean_action not in _ACTION_ROUTES:
        allowed = ", ".join(sorted(_ACTION_ROUTES))
        raise FailException(f"FetchGrid Instagram 不支持的 action '{clean_action}'，可选值：{allowed}")

    clean_target = str(target or "").strip().lstrip("@")
    if not clean_target:
        raise FailException("FetchGrid Instagram 查询失败：target 不能为空")

    route, primary_key = _ACTION_ROUTES[clean_action]
    payload = _parse_extra_json(extra_json)
    payload.setdefault(primary_key, clean_target)
    result = request_fetchgrid_json("POST", route, json_body=payload, require_auth=True)
    return format_json_output(result)


@add_attribute("args_schema", FetchGridInstagramArgsSchema)
def fetchgrid_instagram(**kwargs: Any) -> StructuredTool:
    """FetchGrid Instagram 公开达人、Reels 收藏数与账号国家核验工具。"""
    default_action = str(kwargs.get("action") or "profile").strip().lower() or "profile"

    return StructuredTool.from_function(
        name="fetchgrid_instagram",
        description=(
            "查询 Instagram 公开主页资料与商务邮箱、Reels 播放量与收藏数（save_count）、"
            "账号真实所属国家/地区（about）、关键词搜 Reels、评论、相似达人及被标作品。需要配置 FETCHGRID_API_KEY。"
        ),
        func=lambda action=None, target="", extra_json="{}": _run_instagram(
            action=action or default_action,
            target=target,
            extra_json=extra_json,
        ),
        args_schema=FetchGridInstagramArgsSchema,
    )
