"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactileInput, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

const sectionCls =
  "rounded-[18px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] p-5 space-y-3";
const preCls =
  "max-h-64 overflow-auto rounded-[12px] bg-[var(--ds-surface-cream)] border border-[var(--ds-border-hairline)] p-3 font-mono text-[11px] text-[var(--ds-ink-primary)] whitespace-pre-wrap break-all";

export function BillingApiView() {
  const qc = useQueryClient();
  const plans = useQuery({ queryKey: ["hedra", "plans"], queryFn: () => HedraService.plans() });
  const addons = useQuery({ queryKey: ["hedra", "addons"], queryFn: () => HedraService.addons() });
  const cur = useQuery({ queryKey: ["hedra", "plan-cur"], queryFn: () => HedraService.currentPlan() });
  const keys = useQuery({ queryKey: ["hedra", "keys"], queryFn: () => HedraService.listKeys() });
  const [label, setLabel] = useState("");
  const [newKey, setNewKey] = useState("");
  const [verifyOut, setVerifyOut] = useState<unknown>(null);
  const inv = () => { qc.invalidateQueries({ queryKey: ["hedra", "plan-cur"] }); qc.invalidateQueries({ queryKey: ["hedra", "keys"] }); };
  const choose = useMutation({ mutationFn: (id: string) => HedraService.choosePlan(id), onSuccess: inv });
  const mk = useMutation({ mutationFn: () => HedraService.createKey(label), onSuccess: (d: unknown) => { setNewKey((d as { key: string }).key); inv(); } });
  const curPlan = (cur.data ?? {}) as { plan?: { name: string }; launch_note?: string };
  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader topic="system-management" moduleColor="blue" title="Bảng giá & API" subtitle="Giai đoạn ra mắt: mọi gói 0đ. Business trở lên mở khóa API." />
        <div className="text-[14px] text-[var(--ds-ink-secondary)]">Gói hiện tại: <b className="text-[var(--ds-ink-primary)]">{curPlan.plan?.name}</b> · {curPlan.launch_note}</div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {(plans.data as { id: string; name: string; channels: number; file_mb: number; cta: string; posts?: string; popular?: boolean; api_keys?: number }[] ?? []).map((p) => (
            <div key={p.id} className={`rounded-[16px] border-[1.5px] p-4 space-y-2 ${p.popular ? "bg-[var(--ds-surface-clean)] border-[var(--ds-bronze-base)] shadow-[0_3px_0_var(--ds-bronze-base)]" : "bg-[var(--ds-surface-cream)] border-[var(--ds-border-hairline)]"}`}>
              <b className="text-[var(--ds-ink-primary)]">{p.name}</b>{p.popular ? " · Phổ biến" : ""} · 0đ<div className="text-[12px] text-[var(--ds-ink-secondary)]">{p.channels} kênh · {p.file_mb} MB · {p.posts}{p.api_keys ? ` · Khóa API: ${p.api_keys}` : ""}</div>
              <TactileButton size="sm" onClick={() => choose.mutate(p.id)}>{p.cta}</TactileButton>
            </div>
          ))}
        </div>
        <section className={sectionCls}>
          <h3 className="text-[16px] font-extrabold text-[var(--ds-ink-primary)]">Trên 40 kênh</h3>
          {((addons.data as { id: string; name: string; price_label: string; note: string }[] | undefined) ?? []).map((a) => (
            <div key={a.id} className="text-[13px] text-[var(--ds-ink-secondary)] py-1"><b className="text-[var(--ds-ink-primary)]">{a.name}</b> · {a.price_label} · {a.note}</div>
          ))}
        </section>
        <section className={sectionCls}>
          <h3 className="text-[16px] font-extrabold text-[var(--ds-ink-primary)]">Tích hợp API (khóa business)</h3>
          <div className="flex gap-2">
            <TactileInput placeholder="Nhãn khóa" value={label} onChange={(e) => setLabel(e.target.value)} />
            <TactileButton onClick={() => mk.mutate()}>Tạo khóa</TactileButton>
          </div>
          {newKey ? <div className="text-[12px] text-[var(--ds-ink-secondary)]">Khóa mới (chỉ hiện 1 lần): <code className="font-mono">{newKey}</code></div> : null}
          {(keys.data as { id: string; label: string; revoked: boolean }[] ?? []).map((k) => (
            <div key={k.id} className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--ds-ink-secondary)]">{k.id} · {k.label} · {k.revoked ? "đã thu hồi" : "đang dùng"}
              {!k.revoked ? <TactileButton variant="destructive" size="sm" onClick={() => HedraService.revokeKey(k.id).then(inv)}>Thu hồi</TactileButton> : null}
              {!k.revoked ? <TactileButton size="sm" onClick={() => HedraService.verifyApiKey({ key_id: k.id }).then(setVerifyOut)}>Verify</TactileButton> : null}
            </div>
          ))}
          {verifyOut ? <pre className={preCls}>{JSON.stringify(verifyOut, null, 2)}</pre> : null}
        </section>
      </div>
    </div>
  );
}
