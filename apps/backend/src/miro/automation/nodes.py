"""Automation Workflow 01 — node registry (M1).

Dung agent ToolRegistry lam nen: moi node native la mot entry co schema,
side-effect policy, timeout, retry, permission. Khong node gia.
"""
from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class NodeTypeSpec:
    type: str
    title: str
    side_effect: bool = False
    requires_approval: bool = False
    timeout_s: float = 60.0
    max_retries: int = 0
    description: str = ""


@dataclass
class NodeRegistry:
    _types: dict[str, NodeTypeSpec] = field(default_factory=dict)

    def register(self, spec: NodeTypeSpec) -> NodeTypeSpec:
        if spec.type in self._types:
            raise ValueError(f"Node type '{spec.type}' da dang ky.")
        self._types[spec.type] = spec
        return spec

    def get(self, name: str) -> NodeTypeSpec:
        try:
            return self._types[name]
        except KeyError:
            raise KeyError(f"Node type '{name}' chua dang ky.") from None

    def names(self) -> list[str]:
        return sorted(self._types)


def default_node_registry() -> NodeRegistry:
    """MVP node types (scope M1 — chi nhung gi engine thuc thi duoc)."""
    reg = NodeRegistry()
    reg.register(NodeTypeSpec("manual", "Manual trigger",
                              description="Khoi chay thu cong tu UI/API."))
    reg.register(NodeTypeSpec("schedule", "Schedule trigger (M2)",
                              description="Ref-only o M1: chua dispatch."))
    reg.register(NodeTypeSpec("input", "Input",
                              description="Nhan inputs luc start run."))
    reg.register(NodeTypeSpec("native_tool", "Native Miro capability",
                              description="Goi 1 tool trong agent registry (read-only truoc)."))
    reg.register(NodeTypeSpec("condition", "Condition",
                              description="Re nhanh theo bieu thuc don gian."))
    reg.register(NodeTypeSpec("transform", "Transform",
                              description="Bien doi du lieu bang template {path}."))
    reg.register(NodeTypeSpec("approval", "Approval gate",
                              side_effect=True, requires_approval=True,
                              timeout_s=720.0,
                              description="Pause doi duyet qua PermissionStore."))
    reg.register(NodeTypeSpec("output", "Output/artifact",
                              description="Chot outputs cua run."))
    reg.register(NodeTypeSpec("agent_task", "Agent task (Batch01 contract)",
                              description="Ref-only o M1: cho contract Batch01."))
    return reg
