from __future__ import annotations

import importlib.util
from pathlib import Path


def _load_module():
    module_path = (
        Path(__file__).resolve().parents[3]
        / "internal"
        / "migration"
        / "versions"
        / "f1a2b3c4d5e6_widen_app_icon_column.py"
    )
    spec = importlib.util.spec_from_file_location(
        "f1a2b3c4d5e6_widen_app_icon_column", module_path
    )
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class _FakeBatchOp:
    def __init__(self, calls):
        self._calls = calls

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def alter_column(self, column_name, **kwargs):
        self._calls.append((column_name, kwargs))


class _FakeOp:
    def __init__(self):
        self.calls = []
        self.executed = []

    def batch_alter_table(self, table_name, schema=None):
        return _FakeBatchOp(self.calls)

    def execute(self, statement):
        self.executed.append(statement)


def test_revision_chain_should_extend_current_head():
    module = _load_module()
    assert module.revision == "f1a2b3c4d5e6"
    assert module.down_revision == "a3b4c5d6e7f8"


def test_upgrade_should_widen_app_icon_to_1024():
    module = _load_module()
    fake_op = _FakeOp()
    original_op = module.op
    module.op = fake_op
    try:
        module.upgrade()
    finally:
        module.op = original_op

    assert len(fake_op.calls) == 1
    column_name, kwargs = fake_op.calls[0]
    assert column_name == "icon"
    assert kwargs["existing_type"].length == 255
    assert kwargs["type_"].length == 1024


def test_downgrade_should_restore_app_icon_to_255():
    module = _load_module()
    fake_op = _FakeOp()
    original_op = module.op
    module.op = fake_op
    try:
        module.downgrade()
    finally:
        module.op = original_op

    assert fake_op.executed == ["UPDATE app SET icon = '' WHERE length(icon) > 255"]
    assert len(fake_op.calls) == 1
    column_name, kwargs = fake_op.calls[0]
    assert column_name == "icon"
    assert kwargs["existing_type"].length == 1024
    assert kwargs["type_"].length == 255


def test_upgrade_should_not_mutate_existing_icons():
    module = _load_module()
    fake_op = _FakeOp()
    original_op = module.op
    module.op = fake_op
    try:
        module.upgrade()
    finally:
        module.op = original_op

    assert fake_op.executed == []
    assert len(fake_op.calls) == 1


def test_generated_default_icon_fits_widened_column():
    from internal.model.app import App

    assert App.__table__.c.icon.type.length == 1024
