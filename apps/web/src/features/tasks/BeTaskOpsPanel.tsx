"use client";

import React, { useState } from 'react';
import {
  useBeApprove,
  useBeEvents,
  useBeRestart,
  useBeResume,
  useBeRevoke,
  useBeStop,
  useBeTask,
  useBeTasks,
  useBeWaitStop,
  useCreateBeTask,
} from '@/hooks/data/useRuntime';
import { RuntimeService, type BeTask } from '@/lib/services/runtime.service';
import { useIdemKey } from "@/lib/api/idempotency";
import {
  TactileButton,
  TactileInput,
  TactileMetaChip,
} from '@/features/design-system/components/TactileCommonComponents';

function friendly(e: unknown): string {
  const { code, message, status } = RuntimeService.errMessage(e);
  if (status === undefined) return 'Chưa nối được BE (unreachable). Kiểm tra BE :8770 / NEXT_PUBLIC_API_BASE rồi thử lại.';
  if (status === 404) return `Không tồn tại (404): ${message}`;
  if (status === 409) return `Xung đột (${code ?? '409'}): ${message} — reconcile read-only, không post lại.`;
  return `BE lỗi (${status}${code ? `: ${code}` : ''}): ${message}`;
}

// Panel BE-first dùng chung: task list/detail/events/submit + stop 2-phase
// (stop → wait-stop) + resume/restart + approve/revoke. Không setState local
// giả worker dừng hay approval giả — mọi mutation đi qua BE, fail-closed.
export function BeTaskOpsPanel({ defaultTaskId = '', compact = false }: { defaultTaskId?: string; compact?: boolean }) {
  const [taskId, setTaskId] = useState(defaultTaskId);
  const [prompt, setPrompt] = useState('');
  const submitKey = useIdemKey('fe-ops');
  const [msg, setMsg] = useState('');
  const [msgErr, setMsgErr] = useState(false);

  const list = useBeTasks(20, 5000);
  const detail = useBeTask(taskId || undefined, 2000);
  const events = useBeEvents(taskId || undefined, 2000);
  const create = useCreateBeTask();
  const stop = useBeStop();
  const waitStop = useBeWaitStop();
  const restart = useBeRestart();
  const resume = useBeResume();
  const approve = useBeApprove();
  const revoke = useBeRevoke();

  const say = (m: string, isErr = false) => {
    setMsg(m);
    setMsgErr(isErr);
  };

  const runMut = (
    label: string,
    mutate: (v: string, o: { onSuccess: (r: BeTask) => void; onError: (e: unknown) => void }) => void,
  ) => {
    if (!taskId) {
      say('Chưa chọn BE task id — chọn trong danh sách hoặc nhập id.', true);
      return;
    }
    say('');
    mutate(taskId, {
      // Semantics BE 181ebd2 (STU-CREATE/G-RESTART-01 fixed): sau restart/resume đọc lại
      // state thật rồi mới báo. 200 + status thật: queued/running = run mới đã schedule;
      // needs_attention + error.code = BE từ chối có lý do (OWNERSHIP_UNKNOWN /
      // REMOTE_RESULT_UNKNOWN / RESTART_BUDGET_EXHAUSTED / TASK_NOT_RESUMABLE...) — hiện
      // đúng code + gợi hành động, không báo thành công giả.
      onSuccess: (r) => {
        void detail.refetch().then((fresh) => {
          const fr = fresh.data as BeTask | undefined;
          const st = fr?.status ?? (r as BeTask)?.status;
          const code = fr?.error?.code ?? (r as BeTask)?.error?.code;
          if (st === 'needs_attention' || (label === 'Restart' && st === 'stopped')) {
            say(
              `BE ${label} → trạng thái thật '${st ?? 'unknown'}'${code ? ` (${code})` : ''}: ${fr?.error?.message ?? (r as BeTask)?.error?.message ?? 'chưa tạo run mới'}. Không báo thành công giả; thử Resume / reconcile / tạo task mới.`,
              true,
            );
            return;
          }
          say(`${label} thành công cho ${taskId} — trạng thái thật: ${st ?? 'unknown'}${code ? ` · ${code}` : ''}.`);
        });
      },
      onError: (e) => say(`${label} thất bại: ${friendly(e)}`, true),
    });
  };

  const busy = stop.isPending || waitStop.isPending || restart.isPending || resume.isPending;

  return (
    <div className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-extrabold text-[var(--ds-ink-primary)]">
          BE Task Ops <span className="font-mono text-[11px] text-[var(--ds-ink-muted)]">(POST /tasks · /stop · /wait-stop · /resume · /restart · /approve · /revoke)</span>
        </p>
        <TactileMetaChip label="Source" value={list.isError ? 'BE unreachable' : `BE · ${list.data?.length ?? 0} tasks`} highlight={list.isError} />
      </div>

      {list.isError ? (
        <p className="text-[12.5px] font-semibold text-[var(--sem-error-fg)]">
          {friendly(list.error)}{' '}
          <TactileButton variant="ghost" size="xs" onClick={() => list.refetch()}>Thử lại</TactileButton>
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {(list.data ?? []).slice(0, 10).map((t) => (
            <TactileButton
              key={t.id}
              variant={taskId === t.id ? 'primary-ink' : 'tactile-pill'}
              size="xs"
              onClick={() => setTaskId(t.id)}
            >
              <span className="font-mono">{t.id} · {t.status}</span>
            </TactileButton>
          ))}
          {(list.data ?? []).length === 0 && !list.isLoading && (
            <span className="text-[12px] text-[var(--ds-ink-muted)]">BE chưa có task nào — tạo task mới bên dưới.</span>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1">
          <TactileInput
            value={taskId}
            onChange={(e) => setTaskId(e.target.value.trim())}
            clearable
            onClear={() => setTaskId('')}
            placeholder="BE task id (vd task-…)"
          />
        </div>
        <div className="flex-[2]">
          <TactileInput
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            clearable
            onClear={() => setPrompt('')}
            placeholder="Tạo task mới: mô tả ngắn (submit thật POST /tasks)"
          />
        </div>
        <TactileButton
          variant="warm-bronze"
          size="sm"
          onClick={() => {
            if (!prompt.trim()) {
              say('Nhập mô tả task trước khi submit.', true);
              return;
            }
            say('');
            create.mutate(
              {
                request_id: submitKey.current(),
                message: prompt.trim(),
                videos: [{ title: prompt.trim().slice(0, 100), source: 'fe-task-ops' }],
              },
              {
                onSuccess: (r) => {
                  submitKey.rotate();
                  setTaskId(r.id);
                  setPrompt('');
                  say(`Đã tạo BE task ${r.id} (status ${r.status}).`);
                },
                onError: (e) => say(`Tạo task thất bại: ${friendly(e)}`, true),
              },
            );
          }}
        >
          Submit task
        </TactileButton>
      </div>

      {taskId && (
        <div className="rounded-[12px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-hairline)] p-3 space-y-2">
          {detail.isLoading ? (
            <p className="text-[12.5px] text-[var(--ds-ink-secondary)]">Đang tải BE task {taskId}…</p>
          ) : detail.isError || !detail.data ? (
            <p className="text-[12.5px] font-semibold text-[var(--sem-error-fg)]">
              {detail.isError ? friendly(detail.error) : 'Không có dữ liệu.'}{' '}
              <TactileButton variant="ghost" size="xs" onClick={() => { detail.refetch(); events.refetch(); }}>Thử lại</TactileButton>
            </p>
          ) : (
            <>
              <p className="text-[12.5px] font-bold text-[var(--ds-ink-primary)]">
                {detail.data.id} · <span className="font-mono">{detail.data.status}</span>
                {typeof detail.data.revision === 'number' ? ` · rev ${detail.data.revision}` : ''}
                {detail.data.error ? ` · ${detail.data.error.code}: ${detail.data.error.message}` : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                <TactileButton variant="destructive" size="xs" onClick={() => runMut('Stop phase 1', (v, o) => stop.mutate(v, o))}>
                  Stop P1
                </TactileButton>
                <TactileButton
                  variant="destructive"
                  size="xs"
                  onClick={() => {
                    if (!taskId) return;
                    say('');
                    waitStop.mutate(
                      { id: taskId, graceSeconds: 10 },
                      {
                        onSuccess: () => say(`Wait-stop (watchdog 10s) xong cho ${taskId} — worker đã dừng, lease thu hồi.`),
                        onError: (e) => say(`Wait-stop thất bại: ${friendly(e)}`, true),
                      },
                    );
                  }}
                >
                  Chờ dừng P2 (10s)
                </TactileButton>
                <TactileButton variant="primary-ink" size="xs" onClick={() => runMut('Resume', (v, o) => resume.mutate(v, o))}>
                  Resume
                </TactileButton>
                <TactileButton variant="tactile-pill" size="xs" onClick={() => runMut('Restart', (v, o) => restart.mutate(v, o))}>
                  Restart
                </TactileButton>
                <TactileButton
                  variant="warm-bronze"
                  size="xs"
                  onClick={() => {
                    if (!taskId) return;
                    say('');
                    approve.mutate(
                      { id: taskId, item: 0, scope: 'edit', revision: detail.data?.revision ?? 1 },
                      {
                        onSuccess: (r) => say(`Đã duyệt BE scope=${r.scope} rev=${r.revision} (RAM-only — restart BE phải duyệt lại).`),
                        onError: (e) => say(`Duyệt thất bại: ${friendly(e)}`, true),
                      },
                    );
                  }}
                >
                  Duyệt (scope=edit)
                </TactileButton>
                <TactileButton
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    if (!taskId) return;
                    say('');
                    revoke.mutate(
                      { id: taskId, item: 0 },
                      {
                        onSuccess: () => say('Đã thu hồi approval BE (item 0).'),
                        onError: (e) => say(`Thu hồi thất bại: ${friendly(e)}`, true),
                      },
                    );
                  }}
                >
                  Thu hồi
                </TactileButton>
              </div>
              {!compact && (
                <div className="text-[12px] text-[var(--ds-ink-secondary)]">
                  {events.isLoading ? 'Đang tải events…' : events.isError ? 'Không tải được events BE.' : events.data?.length ? (
                    <ul className="space-y-1">
                      {events.data.slice(0, 8).map((e) => (
                        <li key={e.sequence} className="font-mono-tech">#{e.sequence} · {e.type} · {e.timestamp}</li>
                      ))}
                    </ul>
                  ) : (
                    'Chưa có events — task mới hoặc chưa phát sinh sự kiện.'
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {(msg || busy || create.isPending || approve.isPending || revoke.isPending) && msg && (
        <p className={`text-[12.5px] font-semibold ${msgErr ? 'text-[var(--sem-error-fg)]' : 'text-[var(--sem-success-fg)]'}`}>{msg}</p>
      )}
    </div>
  );
}
