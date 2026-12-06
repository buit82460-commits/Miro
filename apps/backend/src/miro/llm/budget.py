"""BudgetTracker ΓÇö pre-check + post-check moi LLM call (spec ┬º23, C gate).

Fail-closed theo steps/calls/time. Cost chi enforce khi provider co usage
+ gia tin cay; nguoc lai UI ghi "chi phi chua xac dinh".
"""
from __future__ import annotations

import time
from dataclasses import dataclass, field


@dataclass
class Budget:
    max_steps: int = 12
    max_llm_calls: int = 15
    active_timeout_s: int = 300
    est_cost_usd: float = 0.50
    daily_cost_cap: float | None = None


class BudgetExceeded(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass
class BudgetTracker:
    budget: Budget = field(default_factory=Budget)
    steps: int = 0
    llm_calls: int = 0
    est_cost_usd: float = 0.0
    _t0: float = field(default_factory=time.monotonic)

    def pre_check(self) -> None:
        if self.steps >= self.budget.max_steps:
            raise BudgetExceeded("BUDGET_STEPS_EXCEEDED",
                                 f"Vuot {self.budget.max_steps} steps.")
        if self.llm_calls >= self.budget.max_llm_calls:
            raise BudgetExceeded("BUDGET_CALLS_EXCEEDED",
                                 f"Vuot {self.budget.max_llm_calls} LLM calls.")
        if (time.monotonic() - self._t0) >= self.budget.active_timeout_s:
            raise BudgetExceeded("BUDGET_TIMEOUT_EXCEEDED",
                                 f"Vuot {self.budget.active_timeout_s}s active.")
        if (self.budget.daily_cost_cap is not None
                and self.est_cost_usd >= self.budget.daily_cost_cap):
            raise BudgetExceeded("BUDGET_COST_EXCEEDED",
                                 "Vuot daily cost cap.")

    def post_check(self, usage_input: int = 0, usage_output: int = 0,
                   cost_usd: float | None = None,
                   cost_unknown: bool = True) -> dict:
        self.llm_calls += 1
        if cost_usd is not None and not cost_unknown:
            self.est_cost_usd += cost_usd
        return {"llm_calls": self.llm_calls,
                "cost_known": not cost_unknown,
                "cost_note": ("" if not cost_unknown
                              else "chi phi chua xac dinh")}

    def note_step(self) -> None:
        self.steps += 1
