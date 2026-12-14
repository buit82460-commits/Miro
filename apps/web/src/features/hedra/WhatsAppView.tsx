"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactileInput, TactilePageHeader, TactileSemanticBadge } from "@/features/design-system/components/TactileCommonComponents";

export function WhatsAppView() {
  const qc = useQueryClient();
  const st = useQuery({ queryKey: ["hedra", "wa"], queryFn: () => HedraService.waStatus() });
  const [phone, setPhone] = useState("");
  const inv = () => qc.invalidateQueries({ queryKey: ["hedra", "wa"] });
  const conn = useMutation({ mutationFn: () => HedraService.waConnect(phone), onSuccess: inv });
  const s = (st.data ?? {}) as { status: string; phone_number: string; ai_paused: boolean };
  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader topic="desktop" moduleColor="sand" title="WhatsApp Coexistence" subtitle="Giữ app trên điện thoại + Cloud API. Nhân viên nhắn tay → AI tạm dừng ngay." />
        <div className="flex flex-wrap items-center gap-2 text-[14px] text-[var(--ds-ink-secondary)]">
          Trạng thái: <TactileSemanticBadge tone={s.ai_paused ? "warning" : "success"}>{s.status}</TactileSemanticBadge> · {s.phone_number} · AI {s.ai_paused ? "TẠM DỪNG" : "đang trực"}
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex-1 min-w-[200px]">
            <TactileInput placeholder="Số điện thoại" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <TactileButton onClick={() => conn.mutate()} disabled={!phone}>Kết nối Coexistence</TactileButton>
          <TactileButton onClick={() => HedraService.waTakeover("staff-tay").then(inv)}>Giả lập nhân viên nhắn tay</TactileButton>
          <TactileButton onClick={() => HedraService.waResume().then(inv)}>AI trực lại</TactileButton>
        </div>
      </div>
    </div>
  );
}
