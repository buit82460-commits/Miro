"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bot, Globe, KeyRound, RefreshCw } from "lucide-react";
import { useConnectionAccounts, usePlatforms } from "@/hooks/data/useConnections";
import { AiProviderPanel } from "@/features/integrations/AiProviderPanel";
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

export type IntegrationSubTab = "overview" | "accounts" | "models" | "providers" | "platforms";

export function IntegrationsHubView({ initialTab = "overview" }: { initialTab?: IntegrationSubTab }) {
  const acc = useConnectionAccounts();
  const plat = usePlatforms();
  const { browserProfiles } = useMiroScenario();
  const [activeTab, setActiveTab] = useState<IntegrationSubTab>(initialTab);

  const beAccounts: Array<Record<string, unknown>> = Array.isArray(acc.data)
    ? (acc.data as Array<Record<string, unknown>>)
    : [];

  const scenarioAccounts = [
    { id: "acc-threads-kem", platform: "Threads", handle: "@kemkhongta", profile: "Profile 20", credentialRef: "cred_ref://keychain/threads_kemkhongta", verifyState: "REA-MẮT Verified", isDefault: true, tone: "success" as SemanticBadgeTone },
    { id: "acc-tiktok-hao", platform: "TikTok", handle: "@haodaojrk5", profile: "Profile 20", credentialRef: "cred_ref://keychain/tiktok_haodaojrk5", verifyState: "REA-MẮT Verified", isDefault: true, tone: "success" as SemanticBadgeTone },
    { id: "acc-yt-banh", platform: "YouTube", handle: "Bảnh Love You", profile: "Profile 7", credentialRef: "cred_ref://keychain/yt_banhloveyou", verifyState: "Verified (Profile 7)", isDefault: false, tone: "info" as SemanticBadgeTone },
    { id: "acc-fb-kans", platform: "Facebook", handle: "KANS Vietnam Official", profile: "Profile 20", credentialRef: "cred_ref://keychain/fb_kans_page", verifyState: "Standby", isDefault: false, tone: "neutral" as SemanticBadgeTone },
  ];

  const platformAdapters = [
    { id: "plt-threads", name: "Threads Adapter", path: "miro/adapters/threads.py", status: "READY", q1ToQ10: "10/10 Passed", capabilities: ["List", "Draft", "Publish", "Reconcile", "Watch"], version: "v2.4.0" },
    { id: "plt-tiktok", name: "TikTok Studio Adapter", path: "miro/adapters/tiktok.py", status: "READY", q1ToQ10: "10/10 Passed", capabilities: ["List", "Download", "Draft", "Publish", "Reconcile"], version: "v2.3.1" },
    { id: "plt-facebook", name: "Facebook Creator Adapter", path: "miro/adapters/facebook.py", status: "READY", q1ToQ10: "10/10 Passed", capabilities: ["List", "Draft", "Publish", "Reconcile"], version: "v1.9.0" },
    { id: "plt-youtube", name: "YouTube Studio Adapter", path: "miro/adapters/youtube.py", status: "DEGRADED", q1ToQ10: "9/10 (Check Quota)", capabilities: ["List", "Download", "Draft", "Reconcile"], version: "v1.5.2" },
  ];

  const aiModelsAndProviders = [
    { id: "prv-local-media", name: "REA-MEDIA Native Engine", kind: "Media Intelligence", model: "FFmpeg + OpenCV + OCR Adapter", status: "Available", costGate: "Free Local", note: "Adapter duy nhất miro/media_intel" },
    { id: "prv-llm-orchestrator", name: "Miro Local-first Reasoning Router", kind: "AI Planning & Synthesis", model: "Claude / GPT Structured Contract", status: "Available", costGate: "Token Budget Guard", note: "Hỗ trợ 5 Execution Strategies" },
    { id: "prv-vlm-remake", name: "Paid VLM & Video Generation", kind: "Creative Generation", model: "Multimodal VLM / Video Synth", status: "Conditional", costGate: "require_generation_approval", note: "Cấm auto-run — bắt buộc Approval Gate theo task" },
    { id: "prv-sherpa-stt", name: "Sherpa ONNX Offline ASR", kind: "Speech-to-Text & Diarization", model: "sherpa-onnx-vi-int8", status: "Partial", costGate: "Free Local", note: "Cần tải thêm gói model diarization nâng cao" },
  ];

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1240px] space-y-4">
        <TactilePageHeader
          topic="system-management"
          moduleColor="mint"
          title="Tích hợp, Tài khoản & Platform Registry."
          subtitle="Quản lý tập trung Connected Accounts (chỉ lưu credential_ref, cấm plaintext), Browser Connections, AI Models/Providers và Platform Adapters (1 adapter/platform)."
          pills={[
            { id: "acc", label: `${scenarioAccounts.length} Connected Accounts` },
            { id: "plt", label: `${platformAdapters.length} Platform Adapters` },
            { id: "p20", label: `${browserProfiles.length} Chrome Profiles` },
          ]}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <MaturityBadge level="Integrated" track="Track A" />
              <TactileButton
                variant="tactile-pill"
                size="sm"
                icon={<RefreshCw className="size-3.5" />}
                onClick={() => {
                  void acc.refetch();
                  void plat.refetch();
                }}
              >
                Tải lại BE
              </TactileButton>
              <Link href="/settings/connections" className="ds-btn-bronze px-3.5 py-1.5 rounded-full text-[12.5px] font-bold">
                Quản lý Kết nối BE
              </Link>
              <Link href="/settings/platforms" className="ds-btn-tactile px-3.5 py-1.5 rounded-full text-[12.5px] font-bold">
                Platform Registry BE
              </Link>
            </div>
          }
        />

        <ProjectContextBar />
        <FourDimStateBar screenTitle="Screen Group T — Integrations, Accounts, Models & Platforms" maturity="Integrated" track="Track A" />

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "overview", label: "Tổng quan Tích hợp" },
              { id: "accounts", label: "Connected Accounts (@kemkhongta...)" },
              { id: "platforms", label: "Platform Registry (1 Adapter/Platform)" },
              { id: "models", label: "AI Models & Cost Gates" },
              { id: "providers", label: "Browser & Media Providers" },
            ] as const
          ).map((t) => (
            <TactileButton
              key={t.id}
              variant={activeTab === t.id ? "primary-ink" : "tactile-pill"}
              size="sm"
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </TactileButton>
          ))}
        </div>

        {/* Connected Accounts Section */}
        {(activeTab === "overview" || activeTab === "accounts") && (
          <div className="ds-tactile-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                  <KeyRound className="size-4 text-[#6E582C]" /> Tài khoản Mạng xã hội & Ranh giới Xác thực (Credential Boundaries)
                </h2>
                <p className="text-[12.5px] font-medium text-[#4E4A40]">
                  Mọi tài khoản chỉ lưu <code className="font-mono bg-[#EFE6D1] px-1.5 py-0.5 rounded">credential_ref</code>, tuyệt đối không lưu plaintext password (`CREDENTIAL_PLAINTEXT_DENIED`). Xác minh Actor trực tiếp trên tab đang mở (`verify_actor`).
                </p>
              </div>
              <Link href="/settings/connections" className="ds-btn-tactile px-3 py-1 rounded-full text-[12px] font-bold">
                + Thêm / Verify Account trên BE
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {scenarioAccounts.map((a) => (
                <div
                  key={a.id}
                  className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-extrabold text-[#1D1C27]">
                        {a.platform} · {a.handle}
                      </span>
                      {a.isDefault && <TactileMetaChip value="Default" />}
                    </div>
                    <TactileSemanticBadge tone={a.tone}>{a.verifyState}</TactileSemanticBadge>
                  </div>
                  <div className="text-[12px] font-medium text-[#4E4A40] space-y-0.5">
                    <p>Chrome Profile Binding: <b className="text-[#1D1C27]">{a.profile}</b></p>
                    <p className="font-mono text-[11px] text-[#6E582C]">Ref: {a.credentialRef}</p>
                  </div>
                </div>
              ))}
            </div>

            {beAccounts.length > 0 && (
              <div className="pt-2 border-t border-[#DED6C6] space-y-1.5">
                <p className="text-[12px] font-extrabold text-[#6E582C]">Tài khoản trả về trực tiếp từ Backend :8770 ({beAccounts.length}):</p>
                {beAccounts.map((a, idx) => (
                  <div key={String(a.id ?? idx)} className="rounded-[10px] bg-[#FEFDFA] border border-[#CFC4B0] px-3 py-2 text-[12.5px]">
                    <b>{String(a.platform)}/{String(a.account_id)}</b> · {String(a.status)}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Platform Registry Section */}
        {(activeTab === "overview" || activeTab === "platforms") && (
          <div className="ds-tactile-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                  <Globe className="size-4 text-[#2E7D4F]" /> Platform Adapter Registry (Chuẩn PLATFORM_RUNBOOK.md)
                </h2>
                <p className="text-[12.5px] font-medium text-[#4E4A40]">
                  Mỗi nền tảng có duy nhất 1 adapter được bảo trì. Cấm viết adapter mới khi chưa hoàn tất trinh sát REA Q1–Q10 read-only.
                </p>
              </div>
              <Link href="/settings/platforms" className="ds-btn-tactile px-3 py-1 rounded-full text-[12px] font-bold">
                Clone / Update / Rollback Registry
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {platformAdapters.map((p) => (
                <div key={p.id} className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[14px] font-extrabold text-[#1D1C27]">{p.name}</span>
                      <span className="ml-2 font-mono text-[11px] font-bold text-[#6E582C]">{p.version}</span>
                    </div>
                    <TactileSemanticBadge tone={p.status === "READY" ? "success" : "warning"}>
                      {p.status}
                    </TactileSemanticBadge>
                  </div>
                  <p className="font-mono text-[11.5px] text-[#4E4A40]">Source: {p.path} · REA Checklist: <b>{p.q1ToQ10}</b></p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {p.capabilities.map((cap) => (
                      <TactileMetaChip key={cap} value={cap} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Models & Providers Section */}
        {(activeTab === "overview" || activeTab === "models" || activeTab === "providers") && (
          <AiProviderPanel />
        )}
        {(activeTab === "overview" || activeTab === "models" || activeTab === "providers") && (
          <div className="ds-tactile-card p-5 space-y-3">
            <h2 className="text-[16px] font-extrabold text-[#1D1C27] flex items-center gap-2">
              <Bot className="size-4 text-[#6E4CB0]" /> AI Models, Media Providers & Cost / Approval Boundaries
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {aiModelsAndProviders.map((m) => (
                <div key={m.id} className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-extrabold text-[#1D1C27]">{m.name}</span>
                    <TactileSemanticBadge
                      tone={m.status === "Available" ? "success" : m.status === "Conditional" ? "approval" : "warning"}
                    >
                      {m.status}
                    </TactileSemanticBadge>
                  </div>
                  <p className="text-[12.5px] font-bold text-[#6E582C]">{m.kind} · {m.model}</p>
                  <p className="text-[12px] font-medium text-[#4E4A40]">{m.note}</p>
                  <div className="pt-1">
                    <TactileMetaChip value={`Gate: ${m.costGate}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
