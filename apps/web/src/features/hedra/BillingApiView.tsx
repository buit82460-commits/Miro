"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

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
    <div style={{ padding: 24, display: "grid", gap: 16 }}>
      <TactilePageHeader topic="system-management" moduleColor="blue" title="Bảng giá & API" subtitle="Giai đoạn ra mắt: mọi gói 0đ. Business trở lên mở khóa API." />
      <div>Gói hiện tại: <b>{curPlan.plan?.name}</b> · {curPlan.launch_note}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12 }}>
        {(plans.data as { id: string; name: string; channels: number; file_mb: number; cta: string; posts?: string; popular?: boolean; api_keys?: number }[] ?? []).map((p) => (
          <div key={p.id} style={{ border: p.popular ? "2px solid #d97706" : "1px solid #e5e5e5", borderRadius: 12, padding: 12 }}>
            <b>{p.name}</b>{p.popular ? " · Phổ biến" : ""} · 0đ<div style={{ fontSize: 12 }}>{p.channels} kênh · {p.file_mb} MB · {p.posts}{p.api_keys ? ` · Khóa API: ${p.api_keys}` : ""}</div>
            <TactileButton onClick={() => choose.mutate(p.id)}>{p.cta}</TactileButton>
          </div>
        ))}
      </div>
      <section style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 16 }}>
        <h3>Trên 40 kênh</h3>
        {((addons.data as { id: string; name: string; price_label: string; note: string }[] | undefined) ?? []).map((a) => (
          <div key={a.id} style={{ fontSize: 13, padding: "4px 0" }}><b>{a.name}</b> · {a.price_label} · {a.note}</div>
        ))}
      </section>
      <section style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 16 }}>
        <h3>Tích hợp API (khóa business)</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <input placeholder="Nhãn khóa" value={label} onChange={(e) => setLabel(e.target.value)} />
          <TactileButton onClick={() => mk.mutate()}>Tạo khóa</TactileButton>
        </div>
        {newKey ? <div style={{ fontSize: 12 }}>Khóa mới (chỉ hiện 1 lần): <code>{newKey}</code></div> : null}
        {(keys.data as { id: string; label: string; revoked: boolean }[] ?? []).map((k) => (
          <div key={k.id} style={{ fontSize: 13 }}>{k.id} · {k.label} · {k.revoked ? "đã thu hồi" : "đang dùng"}
            {!k.revoked ? <TactileButton onClick={() => HedraService.revokeKey(k.id).then(inv)}>Thu hồi</TactileButton> : null}
            {!k.revoked ? <TactileButton onClick={() => HedraService.verifyApiKey({ key_id: k.id }).then(setVerifyOut)}>Verify</TactileButton> : null}
          </div>
        ))}
        {verifyOut ? <pre style={{ fontSize: 12 }}>{JSON.stringify(verifyOut, null, 2)}</pre> : null}
      </section>
    </div>
  );
}
