"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarClock, Eye } from "lucide-react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { useDayPlan } from "@/hooks/data/useRuntime";
import { useMiroScenario } from "@/lib/scenario/kans377-scenario";
import {
  FourDimStateBar,
  ProjectContextBar,
} from "@/features/design-system/components/SharedWorkspaceComponents";
import {
  TactileButton,
  TactilePageHeader,
  TactileSemanticBadge,
} from "@/features/design-system/components/TactileCommonComponents";

export default function ScheduleDetailPage() {
  const p = useParams<{ scheduleId: string }>();
  const id = Array.isArray(p?.scheduleId) ? p.scheduleId[0] : p?.scheduleId;
  const plan = useDayPlan(5000);
  const { dayPlanSlots, reconcilePublicationViaEye } = useMiroScenario();

  const beSlots: Array<Record<string, unknown>> = Array.isArray(
    (plan.data as Record<string, unknown> | undefined)?.slots
  )
    ? ((plan.data as Record<string, unknown>).slots as Array<Record<string, unknown>>)
    : [];
  const beSlot = beSlots.find((x) => String(x.intent_id ?? x.id) === id);
  const scenarioSlot = dayPlanSlots.find((s) => s.id === id) ?? dayPlanSlots[0];

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-[1040px] space-y-4">
          <TactilePageHeader
            topic="automation"
            moduleColor="apricot"
            title={`Chi tiết Lịch trình · ${id ?? "—"}`}
            subtitle="Cấu hình khung giờ, kiểm tra Pre-flight Readiness, đối soát kết quả xuất bản và nhật ký kích hoạt."
            action={
              <Link href="/schedules" className="ds-btn-tactile inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-bold">
                <ArrowLeft className="size-3.5" /> Quay lại Lịch trình
              </Link>
            }
          />

          <ProjectContextBar />
          <FourDimStateBar screenTitle={`Schedule Slot Detail (${id})`} maturity="Integrated" track="Track A" />

          {scenarioSlot && (
            <div className="ds-tactile-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[12px] font-extrabold text-[#6E582C]">{scenarioSlot.timeSlot} (UTC+7)</span>
                  <h2 className="text-[18px] font-extrabold text-[#1D1C27] mt-0.5">{scenarioSlot.title}</h2>
                </div>
                <TactileSemanticBadge
                  tone={
                    scenarioSlot.status === "Verified"
                      ? "success"
                      : scenarioSlot.status === "Unknown Needs Reconcile"
                      ? "unknown"
                      : "warning"
                  }
                >
                  {scenarioSlot.status}
                </TactileSemanticBadge>
              </div>
              <p className="text-[13px] font-medium text-[#4E4A40]">{scenarioSlot.note}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                {scenarioSlot.linkedPublicationId && (
                  <>
                    <TactileButton
                      variant="warm-bronze"
                      size="sm"
                      icon={<Eye className="size-4" />}
                      onClick={() => reconcilePublicationViaEye(scenarioSlot.linkedPublicationId!)}
                    >
                      Đối soát Read-only qua REA-MẮT
                    </TactileButton>
                    <Link
                      href={`/publishing/${scenarioSlot.linkedPublicationId}`}
                      className="ds-btn-tactile px-3.5 py-1.5 rounded-full text-[12.5px] font-bold"
                    >
                      Mở Bài đăng Liên kết
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="ds-tactile-card p-5 space-y-2">
            <h3 className="text-[15px] font-extrabold text-[#1D1C27] flex items-center gap-2">
              <CalendarClock className="size-4 text-[#6E582C]" /> Dữ liệu Slot từ Backend Day-plan
            </h3>
            {!beSlot ? (
              <p className="text-[12.5px] font-medium text-[#7C7465]">
                Không tìm thấy suất `{id}` trực tiếp trong day-plan BE hiện tại (hoặc BE :8770 đang ở chế độ chờ).
              </p>
            ) : (
              <pre className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 text-[12px] font-mono overflow-auto">
                {JSON.stringify(beSlot, null, 2)}
              </pre>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
