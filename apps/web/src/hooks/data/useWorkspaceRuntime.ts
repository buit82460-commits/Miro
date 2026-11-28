"use client";

import { useQuery } from "@tanstack/react-query";
import { HealthService, RuntimeService } from "@/lib/services/runtime.service";
import { PlatformsService } from "@/lib/services/platforms.service";
import type { ExecutionStrategyId } from "@/lib/scenario/kans377-scenario";

// Runtime read-only cho AI Workspace (FE-INT-B).
// BE sở hữu state; FE chỉ đọc + hiển thị trung thực. Mọi query retry:false
// để BE offline không spam network và demo local vẫn dùng được.
export interface WorkspaceRuntimeState {
  beOnline: boolean;
  healthStatus: string;
  bridgeTabCount: number;
  bridgeOk: boolean;
  platformCount: number;
  platformIds: string[];
  beTaskCount: number;
  isLoading: boolean;
  error: string | null;
}

export function useWorkspaceRuntime(pollMs = 8000): WorkspaceRuntimeState {
  const health = useQuery({
    queryKey: ["workspace", "health"],
    queryFn: () => HealthService.check(),
    refetchInterval: pollMs,
    retry: false,
  });
  const runtime = useQuery({
    queryKey: ["workspace", "runtime", "status"],
    queryFn: () => RuntimeService.status(),
    refetchInterval: pollMs,
    retry: false,
  });
  const platforms = useQuery({
    queryKey: ["workspace", "platforms"],
    queryFn: () => PlatformsService.list(),
    refetchInterval: pollMs,
    retry: false,
  });

  const beOnline = health.data?.status === "ok";
  const tabs = runtime.data?.bridge?.tabs ?? [];
  const plats = platforms.data?.platforms ?? [];

  const errParts: string[] = [];
  if (health.isError) errParts.push("health");
  if (runtime.isError) errParts.push("runtime/status");
  if (platforms.isError) errParts.push("platforms");

  return {
    beOnline,
    healthStatus: beOnline ? "ok" : (health.data?.status ?? "offline"),
    bridgeTabCount: typeof runtime.data?.bridge?.count === "number" ? runtime.data.bridge.count : tabs.length,
    bridgeOk: runtime.data?.wiring?.ok === true,
    platformCount: plats.length,
    platformIds: plats.map((p) => String((p as { id?: string }).id ?? "")).filter(Boolean),
    beTaskCount: runtime.data?.tasks?.count ?? 0,
    isLoading: health.isLoading || runtime.isLoading || platforms.isLoading,
    error: errParts.length > 0 ? `BE chưa kết nối (${errParts.join(", ")}) — hiển thị demo local.` : null,
  };
}

// Heuristic FE thuần túy (deterministic, presentation logic) để gợi ý strategy
// khi ở chế độ Auto. KHÔNG phải Backend Strategy Engine, KHÔNG phải Agent
// Intelligence — nhãn nguồn luôn hiển thị ở UI ("Heuristic FE").
// Logic chỉ dựa trên availability thật (BE online + số tab Bridge LIVE),
// không hardcode ID demo nào (res-kans-kol / ana-kans-01...).
export interface AutoStrategyResolution {
  strategyId: ExecutionStrategyId;
  reason: string;
}

export function resolveAutoStrategyId(input: {
  beOnline: boolean;
  bridgeTabCount: number;
}): AutoStrategyResolution {
  if (!input.beOnline) {
    return {
      strategyId: "reuse_result",
      reason: "BE offline — chỉ dùng dữ liệu demo local, không chạy bước live.",
    };
  }
  if (input.bridgeTabCount > 0) {
    return {
      strategyId: "hybrid",
      reason: `BE online + Bridge có ${input.bridgeTabCount} tab LIVE — tái dùng dữ liệu demo, chạy bước live đối soát.`,
    };
  }
  return {
    strategyId: "reuse_result",
    reason: "BE online nhưng chưa thấy tab Bridge LIVE — chưa chạy bước live, chỉ dùng dữ liệu có sẵn.",
  };
}
