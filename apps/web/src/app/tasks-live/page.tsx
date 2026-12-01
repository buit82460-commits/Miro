"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/miro-layout/AppShell";
import { RuntimeService } from "@/lib/services/runtime.service";
import { useBeTasks, useRunMessage } from "@/hooks/data/useRuntime";
import { LiveWorkspacePage } from "@/features/live/LiveWorkspacePage";
import {
  TactileButton,
  TactilePageHeader,
} from "@/features/design-system/components/TactileCommonComponents";

const SAMPLES = [
  { label: "Tìm kiếm mẫu", message: "tim kiem tiktok tong hop 5 video" },
  { label: "Kiểm tra tài khoản", message: "kiem tra tai khoan tiktok dang nhap" },
];

export default function TasksLivePage() {
  const {
    data: tasks,
    isLoading,
    isError,
    error: tasksError,
    refetch,
  } = useBeTasks(20, 2000);
  const run = useRunMessage();
  const [message, setMessage] = useState("");
  const [tabId, setTabId] = useState("0");
  const [limit, setLimit] = useState("5");
  const [videoUrl, setVideoUrl] = useState("");
  const [out, setOut] = useState("");
  const [lastRoute, setLastRoute] = useState("");

  const send = (msg: string) => {
    setOut("");
    setLastRoute("");
    const tid = Number.parseInt(tabId, 10);
    const lim = Number.parseInt(limit, 10);
    run.mutate(
      {
        message: msg,
        tabId: Number.isFinite(tid) ? tid : 0,
        limit: Number.isFinite(lim) ? lim : undefined,
      },
      {
        onSuccess: (r) => {
          setLastRoute(r.route?.job_type ?? "");
          if (r.ok) {
            setOut(
              `OK - route=${r.route?.job_type ?? "?"} - evidence=${r.evidence ? "co" : "khong"}${
                r.task_id ? ` - task ${r.task_id}` : ""
              }`,
            );
          } else if (r.error === "TAB_UNKNOWN") {
            setOut(
              `TAB_UNKNOWN: tab chưa được extension quan sát sau reload. Task ${r.task_id ?? "?"} đã chốt NEEDS_ATTENTION — kiểm tra tab/Bridge rồi giao việc lại, KHÔNG bấm gửi lặp.`,
            );
          } else if (r.error === "NO_ROUTE_MATCH") {
            setOut(`Không khớp route — task ${r.task_id ?? "?"} đã tạo để khỏi mất dấu vết (route=${r.route?.job_type ?? "?"}).`);
          } else {
            setOut(`Lỗi: ${r.error ?? "unknown"}${r.task_id ? ` - task ${r.task_id} (reconcile read-only)` : ""}`);
          }
        },
        onError: (e) => {
          const { code, message: m, status } = RuntimeService.errMessage(e);
          if (status === 503) {
            setOut(`Chưa nối được BE (503). Kiểm tra BE :8770 rồi thử lại. Chi tiết: ${code ?? m}`);
          } else {
            setOut(`Gửi thất bại (${status ?? "?"}): ${code ? `${code}: ` : ""}${m}`);
          }
        },
      },
    );
  };

  const onSend = () => {
    if (message.trim()) send(message.trim());
  };

  const onAnalyzeUrl = () => {
    const u = videoUrl.trim();
    if (!u) return;
    send(`phan tich video tiktok ${u}`);
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-6">
        <div className="mx-auto max-w-[1200px] space-y-4">
          <h1 data-testid="live-title" className="text-[20px] font-extrabold text-[#1D1C27]">
            Giao việc
          </h1>

          {/* Live Backend Dispatch Form (Preserves all data-testid attributes) */}
          <div className="ds-tactile-card p-4 flex flex-wrap gap-2.5 items-center">
            <input
              data-testid="live-input"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="VD: tim kiem tiktok 5 video"
              className="flex-1 min-w-[220px] h-10 rounded-[12px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] px-3.5 text-[13.5px] font-medium text-[#1D1C27]"
            />
            <input
              data-testid="live-tab"
              value={tabId}
              onChange={(e) => setTabId(e.target.value)}
              placeholder="tab_id"
              inputMode="numeric"
              title="tab_id (int, bắt buộc — 0 = autonomous)"
              className="w-[90px] h-10 rounded-[12px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] px-3 text-[13.5px] font-mono text-[#1D1C27]"
            />
            <input
              data-testid="live-limit"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              placeholder="limit"
              inputMode="numeric"
              title="limit (tùy chọn)"
              className="w-[80px] h-10 rounded-[12px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] px-3 text-[13.5px] font-mono text-[#1D1C27]"
            />
            <TactileButton
              variant="warm-bronze"
              size="md"
              data-testid="live-send"
              onClick={onSend}
              disabled={run.isPending || !message.trim()}
            >
              {run.isPending ? "Đang chạy..." : "Giao việc"}
            </TactileButton>
          </div>
          {run.isPending ? <p data-testid="live-loading" className="text-[12.5px] font-bold text-[#6E582C]">Đang gửi tới BE…</p> : null}

          <div className="ds-tactile-card p-4 space-y-3">
            <div>
              <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">Phân tích video (Manual Control)</h4>
              <p className="text-[12px] font-medium text-[#4E4A40]">
                Dán URL video TikTok — Miro tự phân tích qua `miro/media_intel`, không cần cú pháp kỹ thuật.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                data-testid="live-video-url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.tiktok.com/@.../video/..."
                className="flex-1 min-w-[220px] h-9 rounded-[12px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] px-3 text-[13px] text-[#1D1C27]"
              />
              <TactileButton
                variant="tactile-pill"
                size="sm"
                data-testid="live-analyze-url"
                onClick={onAnalyzeUrl}
                disabled={run.isPending || !videoUrl.trim()}
              >
                {run.isPending ? "Đang phân tích..." : "Phân tích video"}
              </TactileButton>
            </div>
            <div className="flex flex-wrap gap-2">
              {SAMPLES.map((s) => (
                <TactileButton
                  key={s.label}
                  variant="tactile-pill"
                  size="xs"
                  data-testid={`live-sample-${s.label}`}
                  onClick={() => send(s.message)}
                  disabled={run.isPending}
                >
                  {s.label}
                </TactileButton>
              ))}
            </div>
            {out ? <p data-testid="live-out" className="text-[13px] font-bold text-[#1D1C27]">{out}</p> : null}
            {lastRoute ? <p data-testid="live-route" className="text-[12px] font-mono text-[#6E582C]">route: {lastRoute}</p> : null}
          </div>

          <div className="ds-tactile-card p-4 space-y-2">
            <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">Task mới nhất (BE :8770)</h4>
            {isLoading ? <p data-testid="live-tasks-loading" className="text-[12.5px] text-[#4E4A40]">Đang tải task…</p> : null}
            {isError ? (
              <p data-testid="live-tasks-error" className="text-[12.5px] font-bold text-[#8A1C1C]">
                {(() => {
                  const { status } = RuntimeService.errMessage(tasksError);
                  return status === undefined
                    ? "Chưa nối được BE (http://127.0.0.1:8770 unreachable). Kiểm tra BE rồi "
                    : `BE lỗi (${status}). Kiểm tra BE rồi `;
                })()}
                <button type="button" onClick={() => void refetch()} className="underline cursor-pointer">
                  thử lại
                </button>
                .
              </p>
            ) : null}
            {!isLoading && !isError && (tasks ?? []).length === 0 ? (
              <p data-testid="live-tasks-empty" className="text-[12.5px] text-[#7C7465]">
                Chưa có task nào. Giao việc đầu tiên ở form trên.
              </p>
            ) : null}
            <ul data-testid="live-task-list" className="list-none p-0 space-y-2">
              {(tasks ?? []).map((t) => (
                <li
                  key={t.id}
                  data-testid={`live-task-${t.id}`}
                  className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3"
                >
                  <Link data-testid={`live-open-${t.id}`} href={`/tasks-live/${t.id}`} className="font-extrabold text-[#1D1C27] underline">
                    {t.id}
                  </Link>{" "}
                  <small data-testid={`live-status-${t.id}`} className="text-[12px] text-[#4E4A40]">
                    - {t.status}
                    {t.error ? ` - ${t.error.code}` : ""}
                    {t.evidence ? " - co evidence" : ""}
                  </small>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Unified Tactile Live Workspace */}
        <LiveWorkspacePage />
      </div>
    </AppShell>
  );
}
