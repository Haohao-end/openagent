"""沙箱后端与按 SANDBOX_PROVIDER 选择后端的工厂函数。

SANDBOX_PROVIDER:
    baidu_cfc（默认）: 百度云函数 CFC 代码沙箱，需要 E2B_API_KEY / E2B_DOMAIN
    boxd             : boxd 云端虚拟机，需要 BOXD_API_KEY
"""
from __future__ import annotations

import logging
import os
from typing import Any

from .baidu_cfc_sandbox_backend import BaiduCfcSandboxBackend
from .boxd_sandbox_backend import BoxdSandboxBackend

logger = logging.getLogger(__name__)

SANDBOX_PROVIDER_BAIDU_CFC = "baidu_cfc"
SANDBOX_PROVIDER_BOXD = "boxd"
SUPPORTED_SANDBOX_PROVIDERS = (SANDBOX_PROVIDER_BAIDU_CFC, SANDBOX_PROVIDER_BOXD)


def get_sandbox_provider() -> str:
    """读取 SANDBOX_PROVIDER，未设置时为 baidu_cfc；不支持的值直接报错。"""
    provider = (os.getenv("SANDBOX_PROVIDER") or "").strip().lower() or SANDBOX_PROVIDER_BAIDU_CFC
    if provider not in SUPPORTED_SANDBOX_PROVIDERS:
        raise ValueError(
            f"不支持的 SANDBOX_PROVIDER={provider!r}，可选值: {', '.join(SUPPORTED_SANDBOX_PROVIDERS)}"
        )
    return provider


def is_sandbox_configured() -> bool:
    """当前选择的沙箱后端是否已配置凭证。SANDBOX_PROVIDER 无效时记录错误并视为未配置。"""
    try:
        provider = get_sandbox_provider()
    except ValueError as exc:
        logger.error("沙箱未启用: %s", exc)
        return False
    if provider == SANDBOX_PROVIDER_BOXD:
        return bool((os.getenv("BOXD_API_KEY") or "").strip())
    return bool((os.getenv("E2B_API_KEY") or "").strip() and (os.getenv("E2B_DOMAIN") or "").strip())


def create_sandbox_backend(
    *,
    timeout: int,
    sandbox_timeout: int,
    template_alias: str | None = None,
    fallback_template_alias: str | None = None,
) -> Any:
    """按 SANDBOX_PROVIDER 创建沙箱后端。模板参数只对百度 CFC 生效。"""
    provider = get_sandbox_provider()
    if provider == SANDBOX_PROVIDER_BOXD:
        return BoxdSandboxBackend(timeout=timeout, sandbox_timeout=sandbox_timeout)
    return BaiduCfcSandboxBackend(
        timeout=timeout,
        sandbox_timeout=sandbox_timeout,
        template_alias=template_alias,
        fallback_template_alias=fallback_template_alias,
    )


__all__ = [
    "BaiduCfcSandboxBackend",
    "BoxdSandboxBackend",
    "SANDBOX_PROVIDER_BAIDU_CFC",
    "SANDBOX_PROVIDER_BOXD",
    "SUPPORTED_SANDBOX_PROVIDERS",
    "create_sandbox_backend",
    "get_sandbox_provider",
    "is_sandbox_configured",
]
