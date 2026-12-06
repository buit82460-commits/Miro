"""Miro agent package: capability router, planner, tool registry, executor.

Port y tuong tu D:/JARVIS-Assistant (router decision, planner steps,
approval classifier) va C:/dubtool core (editor/TTS/voices) ve mot ban
thong nhat tren stack Miro (Pydantic + PermissionStore, revision-gated).
"""
from .capability import CapabilityReceipt, invoke_capability
from .executor import AgentExecutor, EditorRemote, StepResult
from .planner import Plan, PlanStep, Planner
from .registry import (ALLOWED_RUNTIME_CAPABILITIES, ToolRegistry, ToolSpec,
                       default_registry)
from .router import CapabilityRouter, RouteDecision

__all__ = [
    "ALLOWED_RUNTIME_CAPABILITIES",
    "AgentExecutor",
    "CapabilityReceipt",
    "CapabilityRouter",
    "EditorRemote",
    "Plan",
    "PlanStep",
    "Planner",
    "RouteDecision",
    "StepResult",
    "ToolRegistry",
    "ToolSpec",
    "default_registry",
    "invoke_capability",
]
