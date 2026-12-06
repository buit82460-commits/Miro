import { api } from "@/lib/api/http";

// Service cho Automation Workflow 01 (M1): noi BE that qua rewrite /api -> BE
// (NEXT_PUBLIC_API_BASE). BE so huu state (workflows.db); FE chi doc + goi
// mutation, khong bia run/state. Khong luu credential/key tren FE.
const PREFIX = "/api";

export type BeWorkflowNode = {
  id: string;
  type: string;
  title: string;
  config?: Record<string, unknown>;
  next?: string[];
  on_failure?: string;
};

export type BeWorkflow = {
  id: string;
  title: string;
  description?: string;
  revision: number;
  active: boolean;
  nodes: BeWorkflowNode[];
  created_at?: string;
  updated_at?: string;
};

export type BeNodeRun = {
  id: string;
  run_id: string;
  node_id: string;
  node_type: string;
  status: string;
  output?: Record<string, unknown>;
  error?: { code: string; message: string } | null;
  started_at?: string;
  finished_at?: string;
};

export type BeWorkflowRun = {
  id: string;
  workflow_id: string;
  revision: number;
  status: string;
  trigger?: string;
  definition?: { nodes: BeWorkflowNode[]; revision?: number };
  context?: Record<string, unknown>;
  node_runs?: BeNodeRun[];
  current?: string | null;
  pending_approval?: { node_id: string; requested_at: string } | null;
  error?: { code: string; message: string } | null;
  started_at?: string;
  finished_at?: string;
};

export type BeNodeType = {
  type: string;
  title: string;
  side_effect: boolean;
  requires_approval: boolean;
  timeout_s: number;
  max_retries: number;
  description: string;
};

function errMessage(e: unknown): { code?: string; message: string; status?: number } {
  const ax = e as { response?: { status?: number; data?: unknown }; message?: string };
  const status = ax?.response?.status;
  const data = ax?.response?.data as
    | { detail?: { code?: string; message?: string } | string; error?: { code?: string; message?: string } | string }
    | null
    | undefined;
  let code: string | undefined;
  let message = ax?.message ?? "Request failed";
  if (typeof data?.detail === "string") message = data.detail;
  else if (data?.detail && typeof data.detail === "object") {
    code = data.detail.code;
    message = data.detail.message ?? message;
  } else if (data?.error && typeof data.error === "object") {
    code = (data.error as { code?: string }).code;
    message = (data.error as { message?: string }).message ?? message;
  } else if (typeof data?.error === "string") {
    code = data.error;
    message = data.error;
  }
  return { code, message, status };
}

function mvpDefinition(title: string): { title: string; nodes: BeWorkflowNode[] } {
  return {
    title,
    nodes: [
      { id: "n-manual", type: "manual", title: "Manual trigger", next: ["n-input"] },
      { id: "n-input", type: "input", title: "Input", next: ["n-out"] },
      { id: "n-out", type: "output", title: "Output", next: [] },
    ],
  };
}

export const WorkflowService = {
  errMessage,
  list(): Promise<BeWorkflow[]> {
    return api.get<BeWorkflow[]>(`${PREFIX}/workflows`);
  },
  get(id: string): Promise<BeWorkflow> {
    return api.get<BeWorkflow>(`${PREFIX}/workflows/${encodeURIComponent(id)}`);
  },
  create(title: string): Promise<BeWorkflow> {
    return api.post<BeWorkflow>(`${PREFIX}/workflows`, mvpDefinition(title));
  },
  createRaw(payload: Record<string, unknown>): Promise<BeWorkflow> {
    return api.post<BeWorkflow>(`${PREFIX}/workflows`, payload);
  },
  update(id: string, payload: Record<string, unknown>): Promise<BeWorkflow> {
    return api.put<BeWorkflow>(`${PREFIX}/workflows/${encodeURIComponent(id)}`, payload);
  },
  remove(id: string): Promise<{ ok: boolean }> {
    return api.delete<{ ok: boolean }>(`${PREFIX}/workflows/${encodeURIComponent(id)}`);
  },
  revision(id: string, rev: number): Promise<BeWorkflow> {
    return api.get<BeWorkflow>(`${PREFIX}/workflows/${encodeURIComponent(id)}/revisions/${rev}`);
  },
  nodeTypes(): Promise<BeNodeType[]> {
    return api.get<BeNodeType[]>(`${PREFIX}/workflows/nodes/types`);
  },
  start(id: string, inputs: Record<string, unknown> = {}): Promise<BeWorkflowRun> {
    return api.post<BeWorkflowRun>(`${PREFIX}/workflows/${encodeURIComponent(id)}/runs`, {
      inputs,
      trigger: "manual",
    });
  },
  runStatus(runId: string): Promise<BeWorkflowRun> {
    return api.get<BeWorkflowRun>(`${PREFIX}/workflows/runs/${encodeURIComponent(runId)}`);
  },
  stop(runId: string): Promise<BeWorkflowRun> {
    return api.post<BeWorkflowRun>(`${PREFIX}/workflows/runs/${encodeURIComponent(runId)}/stop`);
  },
  approve(runId: string, nodeId: string, approved = true): Promise<BeWorkflowRun> {
    return api.post<BeWorkflowRun>(`${PREFIX}/workflows/runs/${encodeURIComponent(runId)}/approve`, {
      node_id: nodeId,
      approved,
    });
  },
  retry(runId: string, nodeId: string): Promise<BeWorkflowRun> {
    return api.post<BeWorkflowRun>(`${PREFIX}/workflows/runs/${encodeURIComponent(runId)}/retry`, {
      node_id: nodeId,
    });
  },
  runs(id: string, limit = 20): Promise<BeWorkflowRun[]> {
    return api.get<BeWorkflowRun[]>(`${PREFIX}/workflows/${encodeURIComponent(id)}/runs?limit=${limit}`);
  },
};
