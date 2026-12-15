import sys
import types
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from internal.core.tools.builtin_tools.providers.webrouter.webrouter_search import (
    WebRouterSearchArgsSchema,
    WebRouterSearchTool,
    webrouter_search,
)


def _fake_web_router(results=None, error=None):
    router = MagicMock()
    router.__enter__.return_value = router
    router.__exit__.return_value = False
    if error is not None:
        router.search.side_effect = error
    else:
        router.search.return_value = SimpleNamespace(provider="fake", results=results or [])
    cls = MagicMock(return_value=router)
    module = types.ModuleType("web_router")
    module.WebRouter = cls
    return module, cls, router


def _result(url, title="Title", description="Snippet"):
    return SimpleNamespace(url=url, title=title, description=description)


def test_factory_builds_tool_with_clamped_max_results():
    assert webrouter_search.args_schema is WebRouterSearchArgsSchema
    assert isinstance(webrouter_search(), WebRouterSearchTool)
    assert webrouter_search().max_results == 5
    assert webrouter_search(max_results=3).max_results == 3
    assert webrouter_search(max_results=500).max_results == 20
    assert webrouter_search(max_results=0).max_results == 1
    assert webrouter_search(max_results="x").max_results == 5


def test_search_formats_results_and_skips_missing_urls():
    module, _, router = _fake_web_router([
        _result("https://a.example", "A", "first"),
        _result("", "no url"),
        _result("https://b.example", "", ""),
    ])
    with patch.dict(sys.modules, {"web_router": module}):
        output = webrouter_search(max_results=3).invoke({"query": "agents"})

    assert output == "1. A\nhttps://a.example\nfirst\n\n2. https://b.example\nhttps://b.example"
    router.search.assert_called_once_with("agents", max_results=3, timeout=10.0, data_apis=False)


def test_search_is_keyless_and_ignores_environment_keys(monkeypatch):
    monkeypatch.setenv("TAVILY_API_KEY", "fake-tavily")
    monkeypatch.setenv("SERPER_API_KEY", "fake-serper")
    module, cls, _ = _fake_web_router([_result("https://a.example")])
    with patch.dict(sys.modules, {"web_router": module}):
        webrouter_search().invoke({"query": "q"})

    assert cls.call_args == ((), {"use_environment": False})


def test_search_returns_message_on_error_or_empty_or_missing_query():
    module, _, _ = _fake_web_router(error=RuntimeError("provider down"))
    with patch.dict(sys.modules, {"web_router": module}):
        assert webrouter_search().invoke({"query": "q"}) == "WebRouter搜索失败，请稍后重试"

    module, _, _ = _fake_web_router([])
    with patch.dict(sys.modules, {"web_router": module}):
        assert "没有找到" in webrouter_search().invoke({"query": "q"})

    assert webrouter_search().invoke({"query": "  "}) == "WebRouter搜索失败：缺少查询语句"


def test_search_without_package_returns_message(caplog):
    with patch.dict(sys.modules, {"web_router": None}):
        output = webrouter_search().invoke({"query": "q"})

    assert output == "WebRouter搜索不可用：未安装webrouter依赖"
    assert "pip install" in caplog.text


def test_provider_is_registered_with_its_tool():
    from internal.core.tools.builtin_tools.providers.builtin_provider_manager import (
        BuiltinProviderManager,
    )

    manager = BuiltinProviderManager()
    provider = manager.get_provider("webrouter")
    assert provider is not None
    assert provider.provider_entity.category == "search"
    assert provider.get_tool("webrouter_search") is webrouter_search
    assert provider.get_tool_entity("webrouter_search").name == "webrouter_search"
