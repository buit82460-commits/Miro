"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/miro-layout/AppShell";
import { RuntimeService } from "@/lib/services/runtime.service";
import {
  useBeApprove,
  useBeEvents,
  useBeRestart,
  useBeResume,
  useBeRevoke,
  useBeStop,
  useBeTask,
  useBeWaitStop,
} from "@/hooks/data/useRuntime";
import {
  TactileButton,
  TactilePageHeader,
} from "@/features/design-system/components/TactileCommonComponents";

function short(v: unknown): string {
  const s = typeof v === "string" ? v : JSON.stringify(v ?? "");
  return s.length > 500 ? s.slice(0, 500) + "…" : s;
}

function friendly(e: unknown): string {
  const { code, message, status } = RuntimeService.errMessage(e);
  if (status === 404) return "Task không tồn tại (404). Kiểm tra lại ID hoặc danh sách task.";
  if (status === 409) return `Xung đột (${code ?? "409"}): ${message} — reconcile read-only, không post lại.`;
  if (status === 422) return `Dữ liệu chưa hợp lệ (422): ${message}`;
  if (status === 503) return "Chưa nối được BE (503). Kiểm tra BE :8770 rồi thử lại.";
  return `Thất bại (${status ?? "?"}): ${code ? `${code}: ` : ""}${message}`;
}

export default function TaskDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const task = useBeTask(id, 2000);
  const events = useBeEvents(id, 1500);
  const stop = useBeStop();
  const waitStop = useBeWaitStop();
  const restart = useBeRestart();
  const resume = useBeResume();
  const approve = useBeApprove();
  const revoke = useBeRevoke();
  const [msg, setMsg] = useState("");
  const [approval, setApproval] = useState({ item: "0", scope: "edit", revision: "1" });

  const act = (
    label: string,
    fn: () => { mutate: (v: string, o: { onSuccess: (r: unknown) => void; onError: (e: unknown) => void }) => void },
  ) => {
    setMsg("");
    fn().mutate(id!, {
      // F-RESTART-01: đọc lại state thật sau mutation; BE restart silent no-op
      // vẫn trả 200 — phải hiện trạng thái thật, không báo "thành công" giả.
      onSuccess: () => {
        void Promise.all([task.refetch(), events.refetch()]).then(([fresh]) => {
          const st = (fresh.data as { status?: string } | undefined)?.status ?? "unknown";
          if (label === "Khởi động lại" && st === "stopped") {
            setMsg(
              `BE trả 200 nhưng task vẫn 'stopped' — restart không tạo run mới (G-RESTART-01, BE silent no-op). Thử Tiếp tục hoặc tạo task mới.`
            );
            return;
          }
          setMsg(`${label} thành công cho ${id} — trạng thái thật: ${st}.`);
        });
      },
      onError: (e) => setMsg(`${label} thất bại: ${friendly(e)}`),
    });
  };

  const pending = stop.isPending || waitStop.isPending || restart.isPending || resume.isPending;

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-[1040px] space-y-4">
          <TactilePageHeader
            topic="automation"
            moduleColor="apricot"
            title={`Task ${id ?? "—"}`}
            subtitle="Chi tiết tác vụ BE — stop / wait-stop (2-phase) / restart / resume / approve, sự kiện realtime."
          />

          <h1 data-testid="detail-title" className="text-[18px] font-extrabold text-[#1D1C27]">
            Task {id}
          </h1>

          {task.isLoading ? <p className="text-[13px] text-[#4E4A40]">Đang tải task…</p> : null}
          {task.isError ? (
            <p className="text-[13px] font-bold text-[#8A1C1C]">
              {friendly(task.error)}{" "}
              <button type="button" onClick={() => void task.refetch()} className="underline cursor-pointer">
                Thử lại
              </button>
            </p>
          ) : null}

          {task.data ? (
            <div className="ds-tactile-card p-5 space-y-3">
              <p data-testid="detail-status" className="text-[14px] font-semibold text-[#1D1C27]">
                Trạng thái: <b>{task.data.status}</b>
                {task.data.revision !== undefined ? ` · rev ${task.data.revision}` : ""}
                {task.data.error ? ` · ${task.data.error.code}: ${task.data.error.message}` : ""}
              </p>

              {task.data.evidence ? (
                <pre
                  data-testid="detail-evidence"
                  className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 max-w-[860px] overflow-auto text-[12px] font-mono"
                >
                  {short(task.data.evidence)}
                </pre>
              ) : (
                <p data-testid="detail-no-evidence" className="text-[12.5px] text-[#7C7465]">
                  Chưa có evidence.
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  data-testid="detail-stop"
                  disabled={pending}
                  onClick={() => act("Dừng", () => stop)}
                >
                  Dừng task
                </TactileButton>
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  data-testid="detail-wait-stop"
                  disabled={pending}
                  onClick={() => {
                    setMsg("");
                    waitStop.mutate(
                      { id: id!, graceSeconds: 10 },
                      {
                        onSuccess: () => setMsg(`Đã gửi chờ dừng (watchdog 10s) cho ${id}.`),
                        onError: (e) => setMsg(`Chờ dừng thất bại: ${friendly(e)}`),
                      },
                    );
                  }}
                >
                  Chờ dừng (10s)
                </TactileButton>
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  data-testid="detail-restart"
                  disabled={pending}
                  onClick={() => act("Khởi động lại", () => restart)}
                >
                  Khởi động lại
                </TactileButton>
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  data-testid="detail-resume"
                  disabled={pending}
                  onClick={() => act("Tiếp tục", () => resume)}
                >
                  Tiếp tục
                </TactileButton>
              </div>

              <details className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3">
                <summary className="text-[13px] font-bold text-[#1D1C27] cursor-pointer">
                  Approval (RAM-only — mất sau restart BE, cần duyệt lại)
                </summary>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <label className="text-[12px] font-bold text-[#4E4A40]">
                    item{" "}
                    <input
                      data-testid="detail-approve-item"
                      value={approval.item}
                      onChange={(e) => setApproval((a) => ({ ...a, item: e.target.value }))}
                      className="w-[60px] rounded-[8px] border border-[#CFC4B0] bg-[#FEFDFA] px-2 py-1 text-[12px]"
                    />
                  </label>
                  <label className="text-[12px] font-bold text-[#4E4A40]">
                    scope{" "}
                    <input
                      data-testid="detail-approve-scope"
                      value={approval.scope}
                      onChange={(e) => setApproval((a) => ({ ...a, scope: e.target.value }))}
                      className="w-[120px] rounded-[8px] border border-[#CFC4B0] bg-[#FEFDFA] px-2 py-1 text-[12px]"
                    />
                  </label>
                  <label className="text-[12px] font-bold text-[#4E4A40]">
                    revision{" "}
                    <input
                      data-testid="detail-approve-rev"
                      value={approval.revision}
                      onChange={(e) => setApproval((a) => ({ ...a, revision: e.target.value }))}
                      className="w-[80px] rounded-[8px] border border-[#CFC4B0] bg-[#FEFDFA] px-2 py-1 text-[12px]"
                    />
                  </label>
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    data-testid="detail-approve"
                    disabled={approve.isPending}
                    onClick={() => {
                      setMsg("");
                      approve.mutate(
                        {
                          id: id!,
                          item: Number(approval.item) || 0,
                          scope: approval.scope,
                          revision: Number(approval.revision) || 1,
                        },
                        {
                          onSuccess: (r) =>
                            setMsg(
                              `Đã duyệt scope=${r.scope ?? approval.scope} rev=${
                                r.revision ?? approval.revision
                              }. Lưu ý RAM-only — restart BE phải duyệt lại.`
                            ),
                          onError: (e) => setMsg(`Duyệt thất bại: ${friendly(e)}`),
                        },
                      );
                    }}
                  >
                    Duyệt
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    data-testid="detail-revoke"
                    disabled={revoke.isPending}
                    onClick={() => {
                      setMsg("");
                      revoke.mutate(
                        { id: id!, item: Number(approval.item) || 0 },
                        {
                          onSuccess: () => setMsg("Đã thu hồi approval."),
                          onError: (e) => setMsg(`Thu hồi thất bại: ${friendly(e)}`),
                        },
                      );
                    }}
                  >
                    Thu hồi
                  </TactileButton>
                </div>
              </details>

              {msg ? <p data-testid="detail-msg" className="text-[13px] font-bold text-[#6E582C]">{msg}</p> : null}
            </div>
          ) : null}

          <div className="ds-tactile-card p-5 space-y-2">
            <h4 className="text-[15px] font-extrabold text-[#1D1C27]">Tiến độ / sự kiện</h4>
            {events.isLoading ? <p className="text-[12.5px] text-[#4E4A40]">Đang tải events…</p> : null}
            {events.isError ? (
              <p className="text-[12.5px] font-bold text-[#8A1C1C]">
                {friendly(events.error)}{" "}
                <button type="button" onClick={() => void events.refetch()} className="underline cursor-pointer">
                  Thử lại
                </button>
              </p>
            ) : null}
            {!events.isLoading && !events.isError && (events.data ?? []).length === 0 ? (
              <p data-testid="detail-events-empty" className="text-[12.5px] text-[#7C7465]">
                Chưa có sự kiện nào cho task này.
              </p>
            ) : null}
            <ul data-testid="detail-events" className="space-y-1.5 pl-4 text-[12.5px] font-mono text-[#1D1C27]">
              {(events.data ?? []).map((e) => (
                <li key={e.sequence} data-testid={`detail-event-${e.sequence}`}>
                  #{e.sequence} · {e.type} · {e.timestamp} · {short(e.data)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
