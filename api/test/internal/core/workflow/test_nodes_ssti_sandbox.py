import uuid
from uuid import uuid4

import pytest

from internal.core.workflow.entities.node_entity import NodeResult
from internal.core.workflow.entities.variable_entity import VariableEntity, VariableValueType
from internal.core.workflow.nodes.code.code_entity import CodeNodeData
from internal.core.workflow.nodes.llm.llm_entity import LLMNodeData
from internal.core.workflow.nodes.llm.llm_node import LLMNode
from internal.core.workflow.nodes.template_transform.template_transform_entity import (
    TemplateTransformNodeData,
)
from internal.core.workflow.nodes.template_transform.template_transform_node import (
    TemplateTransformNode,
)


def _ref_var(name, ref_node_id, ref_var_name, var_type="string"):
    return VariableEntity(
        name=name,
        type=var_type,
        value={
            "type": VariableValueType.REF.value,
            "content": {"ref_node_id": ref_node_id, "ref_var_name": ref_var_name},
        },
    )


def _previous_result(outputs, node_id=None):
    """Build a previous node result with given outputs (same pattern as existing tests)."""
    source_data = CodeNodeData(id=(node_id or uuid4()), node_type="code", title="source", outputs=[])
    return NodeResult(node_data=source_data, outputs=outputs)


class TestTemplateTransformNodeSSTI:
    """SSTI regression tests for TemplateTransformNode via the real node."""

    def _tpl_node(self, template, inputs):
        return TemplateTransformNode(
            node_data=TemplateTransformNodeData(
                id=uuid4(), node_type="template_transform", title="tpl",
                template=template, inputs=inputs,
            )
        )

    def test_normal_variable_interpolation(self):
        node_id = uuid4()
        node = self._tpl_node(
            "{{name}} is {{age}} years old",
            [_ref_var("name", node_id, "name"), _ref_var("age", node_id, "age", var_type="int")],
        )
        result = node.invoke({"inputs": {}, "outputs": {}, "node_results": [_previous_result({"name": "Alice", "age": 18}, node_id)]})
        assert result["node_results"][0].outputs["output"] == "Alice is 18 years old"

    def test_multi_variable_concatenation(self):
        node_id = uuid4()
        node = self._tpl_node(
            "{{first}} {{last}} <{{role}}>",
            [_ref_var("first", node_id, "first"), _ref_var("last", node_id, "last"), _ref_var("role", node_id, "role")],
        )
        result = node.invoke({"inputs": {}, "outputs": {}, "node_results": [_previous_result({"first": "Jane", "last": "Doe", "role": "dev"}, node_id)]})
        assert result["node_results"][0].outputs["output"] == "Jane Doe <dev>"

    def test_for_loop_with_range_and_conditional(self):
        node = self._tpl_node(
            "{% for i in range(3) %}{{ i }}{% if not loop.last %}, {% endif %}{% endfor %}",
            [],
        )
        result = node.invoke({"inputs": {}, "outputs": {}, "node_results": []})
        assert result["node_results"][0].outputs["output"] == "0, 1, 2"

    def test_if_else_conditional(self):
        node_id = uuid4()
        node = self._tpl_node(
            "{% if flag %}yes{% else %}no{% endif %}",
            [_ref_var("flag", node_id, "flag", var_type="boolean")],
        )
        ok = node.invoke({"inputs": {}, "outputs": {}, "node_results": [_previous_result({"flag": True}, node_id)]})
        assert ok["node_results"][0].outputs["output"] == "yes"
        no = node.invoke({"inputs": {}, "outputs": {}, "node_results": [_previous_result({"flag": False}, node_id)]})
        assert no["node_results"][0].outputs["output"] == "no"

    def test_plain_template_without_variables(self):
        node = self._tpl_node(
            "hello world", []
        )
        result = node.invoke({"inputs": {}, "outputs": {}, "node_results": []})
        assert result["node_results"][0].outputs["output"] == "hello world"

    def test_missing_variable_rendering(self):
        node_id = uuid4()
        node = self._tpl_node(
            "{{ missing }} :: {{ s|upper }}",
            [_ref_var("missing", node_id, "missing"), _ref_var("s", node_id, "s")],
        )
        # missing ref points to a node that never ran -> safely renders as ""
        result = node.invoke({"inputs": {}, "outputs": {}, "node_results": [_previous_result({"s": "hello"}, node_id)]})
        assert result["node_results"][0].outputs["output"] == " :: HELLO"

    def test_str_method_survives_sandbox(self):
        node_id = uuid4()
        node = self._tpl_node("{{ s|upper }}", [_ref_var("s", node_id, "s")])
        result = node.invoke({"inputs": {}, "outputs": {}, "node_results": [_previous_result({"s": "hello"}, node_id)]})
        assert result["node_results"][0].outputs["output"] == "HELLO"

    def test_default_filter_in_direct_sandbox_render(self):
        from jinja2.sandbox import ImmutableSandboxedEnvironment

        env = ImmutableSandboxedEnvironment()
        template = env.from_string("{{ missing|default('fallback') }}")
        assert template.render() == "fallback"

    def test_sandbox_blocks_object_class_access(self):
        node = self._tpl_node(
            "{{ x.__class__.__mro__ }}", [_ref_var("x", uuid4(), "x")]
        )
        with pytest.raises(Exception):
            node.invoke({"inputs": {}, "outputs": {}, "node_results": [_previous_result({"x": ""})]})

    def test_sandbox_object_class_renders_empty(self):
        node = self._tpl_node(
            "{{ x.__class__ }}", [_ref_var("x", uuid4(), "x")]
        )
        result = node.invoke({"inputs": {}, "outputs": {}, "node_results": [_previous_result({"x": ""})]})
        assert result["node_results"][0].outputs["output"] == ""

    def test_sandbox_blocks_globals(self):
        node = self._tpl_node(
            "{{ globals() }}", []
        )
        with pytest.raises(Exception):
            node.invoke({"inputs": {}, "outputs": {}, "node_results": []})

    def test_sandbox_blocks_builtins_and_subclasses(self):
        node = self._tpl_node(
            "{{ [].__class__.__subclasses__() }}", []
        )
        with pytest.raises(Exception):
            node.invoke({"inputs": {}, "outputs": {}, "node_results": []})

    def test_sandbox_blocks_dict_mutation_method(self):
        node = self._tpl_node(
            "{{ d.pop('key') }}", [_ref_var("d", uuid4(), "d")]
        )
        with pytest.raises(Exception):
            node.invoke({"inputs": {}, "outputs": {}, "node_results": [_previous_result({"d": {"key": "val"}})]})

    def test_node_uses_sandboxed_environment(self):
        from jinja2.sandbox import ImmutableSandboxedEnvironment

        node = self._tpl_node("{{ x }}", [_ref_var("x", uuid4(), "x")])
        assert isinstance(node._env, ImmutableSandboxedEnvironment)


class TestLLMNodeSSTI:
    """SSTI regression tests for LLMNode via the real node with mocked model."""

    def _setup(self, monkeypatch):
        class _FakeLLM:
            @staticmethod
            def stream(_prompt, config=None):
                yield type("Chunk", (), {"content": "model-output"})()

        class _FakeLanguageModelService:
            @staticmethod
            def load_language_model(_cfg):
                return _FakeLLM()

        class _FakeInjector:
            @staticmethod
            def get(_cls):
                return _FakeLanguageModelService()

        monkeypatch.setattr("app.http.app.injector", _FakeInjector())

    def test_llm_node_render_template_with_inputs(self, monkeypatch):
        self._setup(monkeypatch)
        node_id = uuid4()
        node = LLMNode(
            node_data=LLMNodeData.model_construct(
                id=uuid4(), node_type="llm", title="llm",
                prompt="Answer {{query}}", language_model_config={},
                inputs=[_ref_var("query", node_id, "query")], outputs=[],
            )
        )
        result = node.invoke({"inputs": {}, "outputs": {}, "node_results": [_previous_result({"query": "test"}, node_id)]})
        assert result["node_results"][0].outputs["output"] == "model-output"

    def test_llm_node_sandbox_blocks_globals(self, monkeypatch):
        self._setup(monkeypatch)
        node = LLMNode(
            node_data=LLMNodeData.model_construct(
                id=uuid4(), node_type="llm", title="llm",
                prompt="{{ globals() }}", language_model_config={}, inputs=[], outputs=[],
            )
        )
        with pytest.raises(Exception):
            node.invoke({"inputs": {}, "outputs": {}, "node_results": []})

    def test_llm_node_uses_sandboxed_environment(self, monkeypatch):
        self._setup(monkeypatch)
        node = LLMNode(
            node_data=LLMNodeData.model_construct(
                id=uuid4(), node_type="llm", title="llm",
                prompt="{{ x }}", language_model_config={}, inputs=[_ref_var("x", uuid4(), "x")], outputs=[],
            )
        )
        from jinja2.sandbox import ImmutableSandboxedEnvironment
        assert isinstance(node._env, ImmutableSandboxedEnvironment)
