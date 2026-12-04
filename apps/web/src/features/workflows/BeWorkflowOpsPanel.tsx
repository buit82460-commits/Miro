"use client";

import React, { useState } from 'react';
import {
  useApproveBeWorkflowRun,
  useBeWorkflowRun,
  useBeWorkflowRuns,
  useBeWorkflows,
  useCreateBeWorkflow,
  useRetryBeWorkflowNode,
  useStartBeWorkflowRun,
  useStopBeWorkflowRun,
} from '@/hooks/data/useWorkflows';
import { WorkflowService, type BeWorkflowRun } from '@/lib/services/workflow.service';
import {
  TactileButton,
  TactileInput,
  TactileMetaChip,
} from '@/features/design-system/components/TactileCommonComponents';

function friendly(e: unknown): string {
  const { code, message, status } = WorkflowService.errMessage(e);
  if (status === undefined) return 'Chưa nối được BE (unreachable). Kiểm tra BE :8770 / NEXT_PUBLIC_API_BASE rồi thử lại.';
  if (status === 404) return `Không tồn tại (404): ${message}`;
  if (status === 409) return `Xung đột (${code ?? '409'}): ${message} — reconcile read-only, không post lại.`;
  return `BE lỗi (${status}${code ? `: ${code}` : ''}): ${message}`;
}

// Panel BE-first cho Automation Workflow 01 (M1): list workflows + start manual
// run that + run status/node_runs + stop/approve/retry. Khong simulation gia,
// khong setState local gia run — moi chuyen trang thai do BE tra ve.
export function BeWorkflowOpsPanel({ defaultWorkflowId = '' }: { defaultWorkflowId?: string }) {
  const [wfId, setWfId] = useState(defaultWorkflowId);
  const [runId, setRunId] = useState('');
  const [title, setTitle] = useState('');
  const [msg, setMsg] = useState('');
  const [msgErr, setMsgErr] = useState(false);

  const list = useBeWorkflows(5000);
  const runs = useBeWorkflowRuns(wfId || undefined, 2000);
  const detail = useBeWorkflowRun(runId || undefined, 1500);
  const create = useCreateBeWorkflow();
  const start = useStartBeWorkflowRun();
  const stop = useStopBeWorkflowRun();
  const approve = useApproveBeWorkflowRun();
  const retry = useRetryBeWorkflowNode();

  const say = (m: string, isErr = false) => {
    setMsg(m);
    setMsgErr(isErr);
  };

  const onSuccessRun = (label: string, r: BeWorkflowRun) => {
    setRunId(r.id);
    say(`${label} thành công — run ${r.id} · rev ${r.revision} · status '${r.status}'.`);
    detail.refetch();
  };
  const onError = (label: string) => (e: unknown) => say(`${label} thất bại: ${friendly(e)}`, true);

  const busy = create.isPending || start.isPending || stop.isPending || approve.isPending || retry.isPending;
  const pendNode = (detail.data?.pending_approval?.node_id as string | undefined) ?? '';

  return (
    <div className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-extrabold text-[#1D1C27]">
          BE Workflow Ops <span className="font-mono text-[11px] text-[#7C7465]">(POST /workflows · /runs · /stop · /approve · /retry)</span>
        </p>
        <TactileMetaChip label="Source" value={list.isError ? 'BE unreachable' : `BE · ${list.data?.length ?? 0} workflows`} highlight={list.isError} />
      </div>

      {list.isError ? (
        <p className="text-[12.5px] font-semibold text-[#B52E2E]">
          {friendly(list.error)}{' '}
          <TactileButton variant="ghost" size="xs" onClick={() => list.refetch()}>Thử lại</TactileButton>
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {(list.data ?? []).slice(0, 10).map((w) => (
            <TactileButton
              key={w.id}
              variant={wfId === w.id ? 'primary-ink' : 'tactile-pill'}
              size="xs"
              onClick={() => setWfId(w.id)}
            >
              <span className="font-mono">{w.id} · rev {w.revision}</span>
            </TactileButton>
          ))}
          {(list.data ?? []).length === 0 && !list.isLoading && (
            <span className="text-[12px] text-[#7C7465]">BE chưa có workflow nào — tạo workflow MVP bên dưới.</span>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1">
          <TactileInput
            value={wfId}
            onChange={(e) => setWfId(e.target.value.trim())}
            clearable
            onClear={() => setWfId('')}
            placeholder="BE workflow id (vd wf-…)"
          />
        </div>
        <div className="flex-[2]">
          <TactileInput
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            clearable
            onClear={() => setTitle('')}
            placeholder="Tạo workflow MVP: tiêu đề (manual→input→output)"
          />
        </div>
        <TactileButton
          variant="warm-bronze"
          size="sm"
          disabled={busy}
          onClick={() => {
            if (!title.trim()) {
              say('Nhập tiêu đề workflow trước khi tạo.', true);
              return;
            }
            say('');
            create.mutate(title.trim(), {
              onSuccess: (w) => {
                setWfId(w.id);
                setTitle('');
                say(`Đã tạo BE workflow ${w.id} (rev ${w.revision}).`);
              },
              onError: onError('Tạo workflow'),
            });
          }}
        >
          Tạo workflow
        </TactileButton>
      </div>

      <div className="flex flex-wrap gap-2">
        <TactileButton
          variant="primary-ink"
          size="sm"
          disabled={busy || !wfId}
          onClick={() => {
            if (!wfId) {
              say('Chưa chọn BE workflow id.', true);
              return;
            }
            say('');
            start.mutate(
              { wfId },
              { onSuccess: (r) => onSuccessRun('Start manual run', r), onError: onError('Start run') },
            );
          }}
        >
          Start manual run (thật)
        </TactileButton>
        <TactileButton
          variant="destructive"
          size="sm"
          disabled={busy || !runId}
          onClick={() => {
            say('');
            stop.mutate(runId, { onSuccess: (r) => onSuccessRun('Stop', r), onError: onError('Stop') });
          }}
        >
          Stop run
        </TactileButton>
        {pendNode && (
          <>
            <TactileButton
              variant="warm-bronze"
              size="sm"
              disabled={busy}
              onClick={() => {
                say('');
                approve.mutate(
                  { runId, nodeId: pendNode, approved: true },
                  { onSuccess: (r) => onSuccessRun('Approve', r), onError: onError('Approve') },
                );
              }}
            >
              Duyệt {pendNode}
            </TactileButton>
            <TactileButton
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                say('');
                approve.mutate(
                  { runId, nodeId: pendNode, approved: false },
                  { onSuccess: (r) => onSuccessRun('Từ chối', r), onError: onError('Từ chối') },
                );
              }}
            >
              Từ chối
            </TactileButton>
          </>
        )}
      </div>

      {wfId && (
        <div className="rounded-[12px] bg-[#FAF5EC] border border-[#DED6C6] p-3 space-y-2">
          <p className="text-[12px] font-extrabold text-[#1D1C27]">
            Run History (BE) — {wfId}
            <TactileButton variant="ghost" size="xs" onClick={() => runs.refetch()}>Tải lại</TactileButton>
          </p>
          {runs.isLoading ? (
            <p className="text-[12px] text-[#7C7465]">Đang tải runs…</p>
          ) : runs.isError ? (
            <p className="text-[12px] font-semibold text-[#B52E2E]">{friendly(runs.error)}</p>
          ) : (runs.data ?? []).length === 0 ? (
            <p className="text-[12px] text-[#7C7465]">Chưa có run nào — bấm Start manual run.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {(runs.data ?? []).slice(0, 10).map((r) => (
                <TactileButton
                  key={r.id}
                  variant={runId === r.id ? 'primary-ink' : 'tactile-pill'}
                  size="xs"
                  onClick={() => setRunId(r.id)}
                >
                  <span className="font-mono">{r.id} · {r.status}</span>
                </TactileButton>
              ))}
            </div>
          )}
        </div>
      )}

      {runId && (
        <div className="rounded-[12px] bg-[#FAF5EC] border border-[#DED6C6] p-3 space-y-2">
          {detail.isLoading ? (
            <p className="text-[12px] text-[#7C7465]">Đang tải BE run {runId}…</p>
          ) : detail.isError || !detail.data ? (
            <p className="text-[12px] font-semibold text-[#B52E2E]">
              {detail.isError ? friendly(detail.error) : 'Không có dữ liệu.'}{' '}
              <TactileButton variant="ghost" size="xs" onClick={() => detail.refetch()}>Thử lại</TactileButton>
            </p>
          ) : (
            <>
              <p className="text-[12px] font-bold text-[#1D1C27]">
                <span className="font-mono">{detail.data.id}</span> · {detail.data.workflow_id} · rev {detail.data.revision} ·{' '}
                <span className="font-mono">{detail.data.status}</span>
                {detail.data.error ? ` · ${detail.data.error.code}: ${detail.data.error.message}` : ''}
              </p>
              <div className="text-[12px] font-mono text-[#4E4A40] space-y-1">
                {(detail.data.node_runs ?? []).map((n) => (
                  <div key={n.id} className="flex flex-wrap items-center gap-2">
                    <span>{n.node_id} ({n.node_type}) → {n.status}</span>
                    {n.status === 'failed' && (
                      <TactileButton
                        variant="ghost"
                        size="xs"
                        disabled={busy}
                        onClick={() => {
                          say('');
                          retry.mutate(
                            { runId, nodeId: n.node_id },
                            { onSuccess: (r) => onSuccessRun(`Retry ${n.node_id}`, r), onError: onError('Retry') },
                          );
                        }}
                      >
                        Retry
                      </TactileButton>
                    )}
                  </div>
                ))}
                {(detail.data.node_runs ?? []).length === 0 && (
                  <span className="text-[#7C7465]">Chưa có node runs.</span>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {msg && (
        <p className={`text-[12.5px] font-semibold ${msgErr ? 'text-[#B52E2E]' : 'text-[#185C37]'}`}>{msg}</p>
      )}
    </div>
  );
}
