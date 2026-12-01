"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, Clock, Eye, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { ensureDayPlan, fetchDayPlan, mapThreadsError, patchDayPlanStatus } from "@/lib/threads/flow";
import { useMiroScenario } from "@/lib/scenario/kans377-scenario";
import {
  FourDimStateBar,
  MaturityBadge,
  ProjectContextBar,
} from "@/features/design-system/components/SharedWorkspaceComponents";
import {
  TactileButton,
  TactileMetaChip,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from "@/features/design-system/components/TactileCommonComponents";

type DayPlan = {
  date?: string;
  status?: string;
  slots?: Array<{ intent_id?: string; state?: string; platform?: string } & Record<string, unknown>>;
};

export function SchedulesPage() {
  const { dayPlanSlots, workflows, reconcilePublicationViaEye } = useMiroScenario();
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [msg, setMsg] = useState("");
  const [msgKind, setMsgKind] = useState<"info" | "error">("info");
  const [busy, setBusy] = useState(false);
  const [noPlan, setNoPlan] = useState(false);
  const [viewTab, setViewTab] = useState<"dayplan" | "calendar" | "reconcile">("dayplan");

  const say = (m: string, kind: "info" | "error" = "info") => {
    setMsg(m);
    setMsgKind(kind);
  };

  const load = useCallback(async () => {
    setBusy(true);
    setMsg("");
    setNoPlan(false);
    try {
      setPlan(await fetchDayPlan());
    } catch (e) {
      const f = mapThreadsError(e);
      if (f.code === "NO_DAY_PLAN" || /NO_DAY_PLAN|chưa có day-plan/i.test(f.message)) {
        setNoPlan(true);
        setPlan(null);
        say("Chưa có day-plan (NO_DAY_PLAN). Bấm “Ensure day-plan” để tạo.", "info");
      } else {
        setPlan(null);
        say(`${f.code}: ${f.message} Hành động: ${f.action}`, "error");
      }
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onEnsure = async () => {
    setBusy(true);
    try {
      const r = await ensureDayPlan();
      say(`Ensure OK — action=${r.action}${r.date ? ` date=${r.date}` : ""}.`);
      await load();
    } catch (e) {
      const f = mapThreadsError(e);
      say(`${f.code}: ${f.message} Hành động: ${f.action}`, "error");
    } finally {
      setBusy(false);
    }
  };

  const onStatus = async (status: "active" | "paused") => {
    setBusy(true);
    try {
      const r = await patchDayPlanStatus(status);
      say(`Day-plan → ${r.status}.`);
      await load();
    } catch (e) {
      const f = mapThreadsError(e);
      say(`${f.code}: ${f.message} Hành động: ${f.action}`, "error");
    } finally {
      setBusy(false);
    }
  };

  const slotTone = (st: string): SemanticBadgeTone => {
    if (st === "Verified") return "success";
    if (st === "Pending") return "info";
    if (st === "Unknown Needs Reconcile") return "unknown";
    if (st === "Deferred" || st === "Missed") return "warning";
    return "neutral";
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader
          topic="automation"
          moduleColor="apricot"
          title="Lịch trình & Day-plan."
          subtitle="Quản lý lịch chạy tự động, khung giờ xuất bản (Day-plan Slots), chống chồng chéo (Overlap Guard) và xử lý Missed Runs / UNKNOWN Reconciliation."
          pills={[
            { id: "tz", label: "UTC+7 · Asia/Ho_Chi_Minh" },
            { id: "slots", label: `${dayPlanSlots.length} Day-plan Slots` },
            { id: "guard", label: "Replay UNKNOWN Locked" },
          ]}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <MaturityBadge level="Integrated" track="Track A" />
              <TactileButton
                variant="tactile-pill"
                size="sm"
                icon={<RefreshCw className="size-3.5" />}
                onClick={() => void load()}
              >
                Tải lại BE
              </TactileButton>
              <TactileButton variant="warm-bronze" size="sm" onClick={() => void onEnsure()}>
                Ensure day-plan
              </TactileButton>
            </div>
          }
        />

        <ProjectContextBar />
        <FourDimStateBar screenTitle="Screen Group G — Scheduling, Calendar & Day-plan" maturity="Integrated" track="Track A" />

        {/* View Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <TactileButton
              variant={viewTab === "dayplan" ? "primary-ink" : "tactile-pill"}
              size="sm"
              onClick={() => setViewTab("dayplan")}
            >
              1. Day-plan Slots (KANS 377 & BE)
            </TactileButton>
            <TactileButton
              variant={viewTab === "calendar" ? "primary-ink" : "tactile-pill"}
              size="sm"
              onClick={() => setViewTab("calendar")}
            >
              2. Lịch định kỳ (Recurring Workflows)
            </TactileButton>
            <TactileButton
              variant={viewTab === "reconcile" ? "primary-ink" : "tactile-pill"}
              size="sm"
              onClick={() => setViewTab("reconcile")}
            >
              3. Hàng đợi Đối soát & Missed Runs
            </TactileButton>
          </div>
          <div className="flex items-center gap-2">
            <TactileMetaChip value="Missed Run Policy: Manual Confirm Required" />
            <TactileMetaChip value="Overlap Policy: Single Lease Lock" />
          </div>
        </div>

        {/* KANS 377 Day-plan Slots Table */}
        <div className="ds-tactile-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[16px] font-extrabold text-[#1D1C27] flex items-center gap-2">
              <CalendarClock className="size-4 text-[#C86728]" /> Kế hoạch Xuất bản & Tự động hóa Trong ngày (Chiến dịch KANS 377)
            </h2>
            <span className="text-[12px] font-bold text-[#6E582C]">
              5 trạng thái chuẩn: Verified · Pending · Deferred · Unknown Needs Reconcile · Missed
            </span>
          </div>

          <div className="space-y-2.5">
            {dayPlanSlots.map((slot) => (
              <div
                key={slot.id}
                className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-extrabold text-[#6E582C] bg-[#EFE6D1] px-2.5 py-0.5 rounded-md border border-[#C9BBA0]">
                      <Clock className="inline size-3 mr-1" />
                      {slot.timeSlot}
                    </span>
                    <TactileSemanticBadge tone={slotTone(slot.status)}>{slot.status}</TactileSemanticBadge>
                    <span className="text-[14px] font-extrabold text-[#1D1C27]">{slot.title}</span>
                  </div>
                  <p className="text-[12.5px] font-medium text-[#4E4A40]">{slot.note}</p>
                  <p className="text-[11.5px] font-bold text-[#7C7465]">
                    Nền tảng: <span className="text-[#1D1C27]">{slot.platform}</span> · Tài khoản:{" "}
                    <span className="text-[#1D1C27]">{slot.account}</span> · Slot ID:{" "}
                    <Link href={`/schedules/${slot.id}`} className="underline text-[#6E582C]">
                      {slot.id}
                    </Link>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {slot.status === "Unknown Needs Reconcile" && slot.linkedPublicationId && (
                    <>
                      <TactileButton
                        variant="warm-bronze"
                        size="xs"
                        icon={<Eye className="size-3.5" />}
                        onClick={() => reconcilePublicationViaEye(slot.linkedPublicationId!)}
                      >
                        Đối soát REA-MẮT ngay
                      </TactileButton>
                      <Link
                        href={`/publishing/${slot.linkedPublicationId}`}
                        className="ds-btn-tactile px-3 py-1 rounded-full text-[12px] font-bold"
                      >
                        Mở Publication
                      </Link>
                    </>
                  )}
                  <Link
                    href={`/schedules/${slot.id}`}
                    className="ds-btn-tactile px-3 py-1 rounded-full text-[12px] font-bold"
                  >
                    Chi tiết Slot
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recurring Workflows Section */}
        {viewTab === "calendar" && (
          <div className="ds-tactile-card p-5 space-y-3">
            <h3 className="text-[15px] font-extrabold text-[#1D1C27]">Lịch chạy Quy trình Tự động (Workflow Triggers)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {workflows.map((wf) => (
                <div key={wf.id} className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-extrabold text-[#1D1C27]">{wf.title}</span>
                    <TactileSemanticBadge tone={wf.status === "active" ? "success" : "warning"}>
                      {wf.status}
                    </TactileSemanticBadge>
                  </div>
                  <p className="text-[12px] text-[#4E4A40]">{wf.description}</p>
                  <p className="font-mono text-[11.5px] font-bold text-[#6E582C]">
                    Cron: {wf.scheduleCron ?? "Manual / On-demand"} · Version: {wf.version}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BE Live Day-plan Section (Preserves all data-testids) */}
        <div className="ds-tactile-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-extrabold text-[#1D1C27]">
              Đồng bộ Day-plan Trực tiếp với Backend (`GET /schedule/day-plan`)
            </h3>
            <TactileMetaChip value="BE Contract Verified" />
          </div>

          {busy && (
            <div className="flex items-center gap-2 rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] px-4 py-3 text-[12.5px] font-bold text-[var(--ds-ink-secondary)]">
              <Loader2 className="size-4 animate-spin" /> Đang đồng bộ day-plan với BE…
            </div>
          )}

          {msg ? (
            <p
              data-testid="schedules-msg"
              className={`text-[12.5px] font-semibold ${
                msgKind === "error" ? "text-[var(--sem-error-fg)]" : "text-[var(--ds-ink-secondary)]"
              }`}
            >
              {msg}
            </p>
          ) : null}

          {noPlan ? (
            <div
              data-testid="schedules-empty"
              className="rounded-[18px] border-[1.5px] border-dashed border-[var(--ds-border-standard)] bg-[var(--ds-surface-cream)] p-6 text-center space-y-3"
            >
              <p className="text-[14px] font-semibold text-[var(--ds-ink-secondary)]">
                Chưa có day-plan nào trên BE (NO_DAY_PLAN).
              </p>
              <TactileButton variant="warm-bronze" size="sm" onClick={() => void onEnsure()}>
                Ensure day-plan ngay
              </TactileButton>
            </div>
          ) : plan ? (
            <div className="rounded-[16px] border-[1.5px] border-[var(--ds-border-standard)] bg-[#FAF5EC] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[15px] font-extrabold text-[var(--ds-ink-primary)]">
                  Day-plan {plan.date ?? ""} ·{" "}
                  <TactileSemanticBadge tone={plan.status === "active" ? "success" : "warning"}>
                    {plan.status ?? "?"}
                  </TactileSemanticBadge>
                </p>
                <div className="flex gap-2">
                  <TactileButton variant="tactile-pill" size="xs" onClick={() => void onStatus("active")}>
                    Active
                  </TactileButton>
                  <TactileButton variant="tactile-pill" size="xs" onClick={() => void onStatus("paused")}>
                    Pause
                  </TactileButton>
                </div>
              </div>
              {(() => {
                const slots = plan.slots ?? [];
                const byState: Record<string, number> = {};
                for (const s of slots) byState[String(s.state ?? "?")] = (byState[String(s.state ?? "?")] ?? 0) + 1;
                return (
                  <p className="text-[12px] text-[#4E4A40]" data-testid="schedules-summary">
                    {slots.length} slots ·{" "}
                    {Object.entries(byState)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(" · ") || "rỗng"}
                  </p>
                );
              })()}
              <div className="space-y-1.5">
                {(plan.slots ?? []).map((s, i) => (
                  <p
                    key={i}
                    className="text-[13px] font-mono text-[#1D1C27]"
                    data-testid={`schedules-slot-${i}`}
                  >
                    {String(s.intent_id ?? `#${i}`)} · {String(s.state ?? "?")} · {String(s.platform ?? "")}
                    {s.scheduled_at ? ` · ${String(s.scheduled_at)}` : ""}
                    {s.post_id ? ` · post ${String(s.post_id)}` : ""}
                    {s.url ? ` · ${String(s.url)}` : ""}
                  </p>
                ))}
                {(plan.slots ?? []).length === 0 ? (
                  <p className="text-[13px] text-[#7C7465]">Day-plan rỗng — không có slot nào.</p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
