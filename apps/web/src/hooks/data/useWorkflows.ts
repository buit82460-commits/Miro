import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { WorkflowService } from "@/lib/services/workflow.service";

export function useBeWorkflows(pollMs = 5000) {
  return useQuery({
    queryKey: ["workflow", "list"],
    queryFn: () => WorkflowService.list(),
    refetchInterval: pollMs,
    retry: false,
  });
}

export function useBeWorkflow(id?: string, pollMs = 5000) {
  return useQuery({
    queryKey: ["workflow", "detail", id],
    queryFn: () => WorkflowService.get(id!),
    enabled: !!id,
    refetchInterval: pollMs,
    retry: false,
  });
}

export function useBeWorkflowRuns(wfId?: string, pollMs = 2000) {
  return useQuery({
    queryKey: ["workflow", "runs", wfId],
    queryFn: () => WorkflowService.runs(wfId!),
    enabled: !!wfId,
    refetchInterval: pollMs,
    retry: false,
  });
}

export function useBeWorkflowRun(runId?: string, pollMs = 1500) {
  return useQuery({
    queryKey: ["workflow", "run", runId],
    queryFn: () => WorkflowService.runStatus(runId!),
    enabled: !!runId,
    refetchInterval: pollMs,
    retry: false,
  });
}

export function useBeNodeTypes() {
  return useQuery({
    queryKey: ["workflow", "node-types"],
    queryFn: () => WorkflowService.nodeTypes(),
    retry: false,
  });
}

function invalidateWf(qc: ReturnType<typeof useQueryClient>, wfId?: string, runId?: string) {
  qc.invalidateQueries({ queryKey: ["workflow", "list"] });
  if (wfId) {
    qc.invalidateQueries({ queryKey: ["workflow", "detail", wfId] });
    qc.invalidateQueries({ queryKey: ["workflow", "runs", wfId] });
  }
  if (runId) qc.invalidateQueries({ queryKey: ["workflow", "run", runId] });
}

export function useCreateBeWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (title: string) => WorkflowService.create(title),
    onSuccess: () => invalidateWf(qc),
  });
}

export function useStartBeWorkflowRun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ wfId, inputs }: { wfId: string; inputs?: Record<string, unknown> }) =>
      WorkflowService.start(wfId, inputs ?? {}),
    onSuccess: (run) => invalidateWf(qc, run.workflow_id, run.id),
  });
}

export function useStopBeWorkflowRun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (runId: string) => WorkflowService.stop(runId),
    onSuccess: (run) => invalidateWf(qc, run.workflow_id, run.id),
  });
}

export function useApproveBeWorkflowRun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ runId, nodeId, approved }: { runId: string; nodeId: string; approved?: boolean }) =>
      WorkflowService.approve(runId, nodeId, approved ?? true),
    onSuccess: (run) => invalidateWf(qc, run.workflow_id, run.id),
  });
}

export function useRetryBeWorkflowNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ runId, nodeId }: { runId: string; nodeId: string }) =>
      WorkflowService.retry(runId, nodeId),
    onSuccess: (run) => invalidateWf(qc, run.workflow_id, run.id),
  });
}
