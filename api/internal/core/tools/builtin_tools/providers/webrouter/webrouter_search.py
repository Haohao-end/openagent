"""WebRouter search tool (opt-in, keyless).

WebRouter (https://github.com/Nimbleway/webrouter) tries keyless search
providers in its own order until one answers. The query is sent to each
provider it tries. This tool never reads provider API keys from the
environment (``use_environment=False``), so keys set for other tools are not
used or sent.
"""

import logging
from typing import Any

from langchain_core.tools import BaseTool
from pydantic import BaseModel, Field

from internal.lib.helper import add_attribute

logger = logging.getLogger(__name__)

_DEFAULT_MAX_RESULTS = 5
_MAX_RESULTS_LIMIT = 20
_DEFAULT_TIMEOUT_SECONDS = 10.0
_SNIPPET_LIMIT = 300


class WebRouterSearchArgsSchema(BaseModel):
    """WebRouter搜索参数描述"""
    query: str = Field(description="需要检索查询的语句")


def _clamp_max_results(value: Any) -> int:
    try:
        number = int(value)
    except (TypeError, ValueError):
        return _DEFAULT_MAX_RESULTS
    return max(1, min(number, _MAX_RESULTS_LIMIT))


class WebRouterSearchTool(BaseTool):
    """使用WebRouter进行无需密钥的网页搜索"""
    name: str = "webrouter_search"
    description: str = (
        "无需API密钥的网页搜索工具，依次尝试多个搜索服务直到有一个返回结果。"
        "当你需要搜索网页或时事时可以使用该工具，输入应该是一个搜索查询语句。"
    )
    args_schema: type[BaseModel] = WebRouterSearchArgsSchema
    max_results: int = _DEFAULT_MAX_RESULTS
    timeout: float = _DEFAULT_TIMEOUT_SECONDS

    def _run(self, *args: Any, **kwargs: Any) -> str:
        query = str(kwargs.get("query", args[0] if args else "")).strip()
        if not query:
            return "WebRouter搜索失败：缺少查询语句"

        try:
            from web_router import WebRouter
        except ImportError:
            logger.warning('WebRouter search needs the webrouter package: pip install "webrouter>=0.18,<0.19"')
            return "WebRouter搜索不可用：未安装webrouter依赖"

        try:
            with WebRouter(use_environment=False) as router:
                response = router.search(
                    query,
                    max_results=self.max_results,
                    timeout=self.timeout,
                    data_apis=False,
                )
        except Exception as exc:
            logger.warning("WebRouter search failed: %s", type(exc).__name__)
            return "WebRouter搜索失败，请稍后重试"

        lines = []
        for result in (getattr(response, "results", None) or [])[: self.max_results]:
            url = str(getattr(result, "url", "") or "").strip()
            if not url:
                continue
            title = str(getattr(result, "title", "") or "").strip() or url
            snippet = str(getattr(result, "description", "") or "").strip()[:_SNIPPET_LIMIT]
            lines.append(f"{len(lines) + 1}. {title}\n{url}\n{snippet}".rstrip())

        if not lines:
            return f"WebRouter没有找到与“{query}”相关的结果"
        return "\n\n".join(lines)


@add_attribute("args_schema", WebRouterSearchArgsSchema)
def webrouter_search(**kwargs) -> BaseTool:
    """WebRouter搜索工具"""
    return WebRouterSearchTool(max_results=_clamp_max_results(kwargs.get("max_results", _DEFAULT_MAX_RESULTS)))
