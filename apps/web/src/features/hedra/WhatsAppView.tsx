"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

export function WhatsAppView() {
  const qc = useQueryClient();
  const st = useQuery({ queryKey: ["hedra", "wa"], queryFn: () => HedraService.waStatus() });
  const [phone, setPhone] = useState("");
  const inv = () => qc.invalidateQueries({ queryKey: ["hedra", "wa"] });
  const conn = useMutation({ mutationFn: () => HedraService.waConnect(phone), onSuccess: inv });
  const s = (st.data ?? {}) as { status: string; phone_number: string; ai_paused: boolean };
  return (
    <div style={{ padding: 24, display: "grid", gap: 16 }}>
      <TactilePageHeader topic="desktop" moduleColor="sand" title="WhatsApp Coexistence" subtitle="Giữ app trên điện thoại + Cloud API. Nhân viên nhắn tay → AI tạm dừng ngay." />
      <div>Trạng thái: <b>{s.status}</b> · {s.phone_number} · AI {s.ai_paused ? "TẠM DỪNG" : "đang trực"}</div>
      <div style={{ display: "flex", gap: 8 }}>
        <input placeholder="Số điện thoại" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <TactileButton onClick={() => conn.mutate()} disabled={!phone}>Kết nối Coexistence</TactileButton>
        <TactileButton onClick={() => HedraService.waTakeover("staff-tay").then(inv)}>Giả lập nhân viên nhắn tay</TactileButton>
        <TactileButton onClick={() => HedraService.waResume().then(inv)}>AI trực lại</TactileButton>
      </div>
    </div>
  );
}
