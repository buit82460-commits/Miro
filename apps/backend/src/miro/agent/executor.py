"""Executor: chay plan step-by-step, gan approval + revision moi hanh dong that.

- Read-only tool: chay ngay, khong doi approval.
- Mutating tool: check PermissionStore (scope + revision) truoc khi goi remote;
  remote tu tang revision; receipt luu lai approval/revision tung step.
- Remote mac dinh la EditorRemote gia lap (mock du an editor/segments).
"""
from __future__ import annotations

from dataclasses import dataclass, field

from ..permissions.store import PermissionError, PermissionStore
from .planner import Plan
from .registry import ToolRegistry


@dataclass
class StepResult:
    tool: str
    ok: bool
    revision: int | None = None
    detail: dict = field(default_factory=dict)


def default_registry_allowlist():
    from .registry import default_registry
    return default_registry(include_library=True)


def build_capability_handlers(library=None, remote=None) -> dict:
    """Factory handler that cho Workflow engine (production injection).

    Cung backend nhu AgentExecutor._handler_for: library.* -> LibraryService;
    editor.*/web.*/report.* -> EditorRemote + honest-empty stubs.
    Workflow truyen dict nay vao Engine(capability_handlers=...) — khong con
    NATIVE_BLOCKED_NO_CONTRACT khi backend san sang; thieu library ->
    handler absent -> contract BLOCKED trung thuc.
    """
    _ex = AgentExecutor(default_registry_allowlist(),
                        library=library,
                        remote=remote or EditorRemote())
    out: dict = {}
    for tool in ("library.import_asset", "library.tag_asset",
                 "editor.set_voice", "editor.cut", "web.search",
                 "web.read", "report.synthesize", "editor.preview"):
        h = _ex._handler_for(tool)
        if h is not None:
            out[tool] = h
    return out


@dataclass
class EditorRemote:
    """Gia lap backend editor co revision (nhu FakeRemote cua tasks/service)."""

    revision: int = 1
    voices: dict[str, dict] = field(default_factory=dict)

    def mutate_voice(self, video_id: str, segment_ids: list[str],
                     voice_id: str, expected_revision: int) -> dict:
        if expected_revision != self.revision:
            raise PermissionError(
                "STALE_REVISION",
                f"Project dang o revision {self.revision}, khong phai {expected_revision}.",
            )
        for seg in segment_ids:
            self.voices[f"{video_id}:{seg}"] = {"voice_id": voice_id}
        self.revision += 1
        return {"revision": self.revision, "segments_updated": segment_ids}

    def preview(self, video_id: str) -> dict:
        items = {k: v for k, v in self.voices.items() if k.startswith(f"{video_id}:")}
        return {"preview_url": f"preview://{video_id}", "segments": items}


class AgentExecutor:
    def __init__(self, registry: ToolRegistry, permissions: PermissionStore | None = None,
                 remote: EditorRemote | None = None, library=None,
                 stop_flag=None):
        self.registry = registry
        self.permissions = permissions or PermissionStore()
        self.remote = remote or EditorRemote()
        self.library = library
        self.stop_flag = stop_flag
        self.receipts: list[dict] = []
    def _handler_for(self, tool: str):
        """Handler ownership: mutating tool that co backend that.

        - library.* -> LibraryService (inject).
        - editor.* -> EditorRemote (voice/cut that qua revision).
        - Khong co backend -> None (contract tra HANDLER_MISSING trung thuc).
        """
        if tool in ("library.import_asset", "library.tag_asset"):
            if self.library is None:
                return None
            def _lib(_tool: str, _args: dict) -> dict:
                return self._run_library(_tool, _args)
            return _lib
        if tool in ("editor.set_voice", "editor.cut", "web.search",
                    "web.read", "report.synthesize", "editor.preview"):
            # EditorRemote + honest-empty stubs thuoc executor (BE-M2).
            def _local(_tool: str, _args: dict) -> dict:
                if _tool in ("editor.set_voice", "editor.cut"):
                    exp = int(_args.get("expected_revision", 0))
                    return self._run_mutating(_tool, _args, exp)
                return self._run_readonly(_tool, _args)
            return _local
        return None

    def run(self, task_id: str, item: int, plan: Plan,
            correlation_id: str = "") -> list[StepResult]:
        from .capability import invoke_capability
        results: list[StepResult] = []
        for step in plan.steps:
            try:
                spec = self.registry.get(step.tool)
            except KeyError:
                # MC-11: unknown tool name (not one of the 6 registered) ->
                # fail-closed record, khong chay.
                results.append(StepResult(tool=step.tool, ok=False,
                                          detail={"error": "UNSUPPORTED_INTENT",
                                                  "message": f"Tool '{step.tool}' "
                                                  "chua dang ky (keyword-prototype)."}))
                raise PermissionError("UNSUPPORTED_INTENT",
                                        f"Tool '{step.tool}' chua dang ky.")
            if not spec.mutating:
                detail = self._run_readonly(step.tool, step.args)
                results.append(StepResult(tool=step.tool, ok=True,
                                          revision=self.remote.revision, detail=detail))
                self.receipts.append({"tool": step.tool, "approval": "auto",
                                      "revision": self.remote.revision,
                                      "correlation_id": correlation_id})
                continue
            expected = int(step.args.get("expected_revision", 0))
            receipt = invoke_capability(
                self.registry, self.permissions, step.tool, step.args,
                task_id=task_id, item_index=item,
                expected_revision=expected,
                correlation_id=correlation_id or f"{task_id}/{item}",
                stop_flag=self.stop_flag,
                handler=self._handler_for(step.tool),
            )
            if not receipt.ok:
                self.receipts.append({"tool": step.tool,
                                      "approval": "denied",
                                      "revision": None,
                                      "correlation_id": receipt.correlation_id,
                                      "error": receipt.error})
                results.append(StepResult(tool=step.tool, ok=False,
                                          detail={"error": receipt.error,
                                                  "correlation_id":
                                                  receipt.correlation_id}))
                if receipt.error in ("UNSUPPORTED_INTENT",):
                    raise PermissionError(receipt.error, step.tool)
                raise PermissionError(receipt.error,
                                        f"Tool '{step.tool}' bi tu choi: "
                                        f"{receipt.error}.")
            detail = dict(receipt.detail)
            results.append(StepResult(tool=step.tool, ok=True,
                                      revision=detail.get("revision"), detail=detail))
            self.receipts.append({"tool": step.tool, "approval": "granted",
                                  "revision": detail.get("revision"),
                                  "correlation_id": receipt.correlation_id})
        return results

    def _run_readonly(self, tool: str, args: dict) -> dict:
        if tool == "editor.preview":
            return self.remote.preview(str(args.get("video_id", "")))
        if tool == "web.search":
            # BE-D3: honest-empty stub — chua co backend search that.
            return {"items": [], "note": "no provider configured"}
        if tool == "web.read":
            # BE-D3: honest-empty stub — chua co backend read that.
            return {"content": "", "note": "no provider configured"}
        if tool == "report.synthesize":
            collected = args.get("collected", [])
            return {"final_answer": f"Tong hop {len(collected)} buoc.", "sources": []}
        raise KeyError(f"Read-only tool '{tool}' chua co trien khai.")

    def _run_mutating(self, tool: str, args: dict, expected_revision: int) -> dict:
        if tool in ("library.import_asset", "library.tag_asset"):
            return self._run_library(tool, args)
        if tool == "editor.set_voice":
            return self.remote.mutate_voice(
                str(args["video_id"]), list(args["segment_ids"]),
                str(args["voice_id"]), expected_revision,
            )
        if tool == "editor.cut":
            if expected_revision != self.remote.revision:
                raise PermissionError("STALE_REVISION", "Revision da cu.")
            self.remote.revision += 1
            return {"revision": self.remote.revision,
                    "plan": args.get("ranges", [])}
        raise KeyError(f"Mutating tool '{tool}' chua co trien khai.")

    def _run_library(self, tool: str, args: dict) -> dict:
        """Batch01 BE-M2: native Library handlers that (SQLite).

        library.import_asset(path, tags) -> {asset_id, sha256, duplicate}
        library.tag_asset(asset_id, tags) -> {asset_id, tags}
        asset_id cua step sau lay tu output step truoc (dependency nghiep vu).
        Contract (invoke_capability) da chan HANDLER_MISSING khi self.library
        la None — day chi con handlers that.
        """
        assert self.library is not None, "contract guarantees handler"
        if tool == "library.import_asset":
            asset = self.library.import_asset(
                str(args.get("path") or ""),
                tags=list(args.get("tags") or []))
            return {"revision": self.remote.revision,
                    "asset_id": asset["id"], "sha256": asset["sha256"],
                    "duplicate": bool(asset.get("duplicate"))}
        if tool == "library.tag_asset":
            asset = self.library.tag(
                str(args.get("asset_id") or ""), list(args.get("tags") or []))
            return {"revision": self.remote.revision,
                    "asset_id": asset["id"], "tags": asset["tags"]}
        raise KeyError(f"Library tool '{tool}' chua co trien khai.")
