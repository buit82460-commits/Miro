"use client";

import Link from "next/link";
import { useState } from "react";
import { YoucareShell } from "@/components/youcare/YoucareShell";
import { RuntimeService } from "@/lib/services/runtime.service";
import {
  TactileButton,
  TactileInput,
} from "@/features/design-system/components/TactileCommonComponents";
import { useBeTasks, useRunMessage } from "@/hooks/data/useRuntime";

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
    <YoucareShell
      title="Giám sát live"
      subtitle="Nhiệm vụ capability qua POST /tasks/run-message. BE sở hữu state; chuyển trang không mất task."
      actions={<Link className="yc-btn primary" href="/tasks">Mở tác vụ</Link>}
    >
      <h1 data-testid="live-title" style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>Giao việc</h1>
      <div className="yc-card" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <TactileInput
            data-testid="live-input"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="VD: tim kiem tiktok 5 video"
            clearable
            onClear={() => setMessage("")}
          />
        </div>
        <div style={{ width: 90 }}>
          <TactileInput
            data-testid="live-tab"
            value={tabId}
            onChange={(e) => setTabId(e.target.value)}
            placeholder="tab_id"
            inputMode="numeric"
            title="tab_id (int, bắt buộc — 0 = autonomous)"
          />
        </div>
        <div style={{ width: 80 }}>
          <TactileInput
            data-testid="live-limit"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            placeholder="limit"
            inputMode="numeric"
            title="limit (tùy chọn)"
          />
        </div>
        <TactileButton variant="warm-bronze" data-testid="live-send" onClick={onSend} disabled={run.isPending || !message.trim()}>
          {run.isPending ? "Đang chạy..." : "Giao việc"}
        </TactileButton>
      </div>
      {run.isPending ? <p data-testid="live-loading">Đang gửi tới BE…</p> : null}

      <div className="yc-card">
        <h4>Phân tích video (Manual Control)</h4>
        <p className="yc-sub">Dán URL video TikTok — Miro tự phân tích, không cần tab hay cú pháp kỹ thuật.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <TactileInput
              data-testid="live-video-url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.tiktok.com/@.../video/..."
              clearable
              onClear={() => setVideoUrl("")}
            />
          </div>
          <TactileButton
            data-testid="live-analyze-url"
            onClick={onAnalyzeUrl}
            disabled={run.isPending || !videoUrl.trim()}
          >
            {run.isPending ? "Đang phân tích..." : "Phân tích video"}
          </TactileButton>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          {SAMPLES.map((s) => (
            <TactileButton variant="ghost" size="sm" key={s.label} data-testid={`live-sample-${s.label}`} onClick={() => send(s.message)} disabled={run.isPending}>
              {s.label}
            </TactileButton>
          ))}
        </div>
        {out ? <p data-testid="live-out">{out}</p> : null}
        {lastRoute ? <p data-testid="live-route">route: {lastRoute}</p> : null}
      </div>

      <div className="yc-card">
        <h4>Task mới nhất (BE)</h4>
        {isLoading ? <p data-testid="live-tasks-loading">Đang tải task…</p> : null}
        {isError ? (
          <p data-testid="live-tasks-error" className="text-[12.5px] font-bold" style={{ color: "var(--sem-error-fg)" }}>
            {(() => {
              const { status } = RuntimeService.errMessage(tasksError);
              return status === undefined
                ? "Chưa nối được BE (http://127.0.0.1:8770 unreachable). Kiểm tra BE rồi "
                : `BE lỗi (${status}). Kiểm tra BE rồi `;
            })()}
            <TactileButton variant="ghost" size="xs" type="button" onClick={() => refetch()}>
              thử lại
            </TactileButton>
            .
          </p>
        ) : null}
        {!isLoading && !isError && (tasks ?? []).length === 0 ? (
          <p data-testid="live-tasks-empty">
            Chưa có task nào. Giao việc đầu tiên ở form trên.
          </p>
        ) : null}
        <ul data-testid="live-task-list" className="list-none p-0 m-0 grid gap-2" style={{ marginTop: 12 }}>
          {(tasks ?? []).map((t) => (
            <li
              key={t.id}
              data-testid={`live-task-${t.id}`}
              className="rounded-[12px] p-3"
              style={{ border: "1px solid var(--ds-border-standard)", background: "var(--ds-surface-clean)" }}
            >
              <Link data-testid={`live-open-${t.id}`} href={`/tasks-live/${t.id}`} style={{ fontWeight: 700 }}>
                {t.id}
              </Link>{" "}
              <small data-testid={`live-status-${t.id}`}>
                - {t.status}
                {t.error ? ` - ${t.error.code}` : ""}
                {t.evidence ? " - co evidence" : ""}
              </small>
            </li>
          ))}
        </ul>
      </div>
    </YoucareShell>
  );
}
