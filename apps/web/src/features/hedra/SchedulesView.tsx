"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

export function SchedulesView() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["hedra", "schedules"], queryFn: () => HedraService.listSchedules() });
  const [name, setName] = useState("");
  const [slots, setSlots] = useState("09:00,19:00");
  const [preview, setPreview] = useState<unknown>(null);
  const create = useMutation({
    mutationFn: () => HedraService.createSchedule({ name, slots: slots.split(",").map((s) => s.trim()).filter(Boolean) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["hedra", "schedules"] }),
  });
  return (
    <div style={{ padding: 24, display: "grid", gap: 16 }}>
      <TactilePageHeader topic="automation" moduleColor="apricot" title="Lịch tự động" subtitle="Khung giờ cố định theo kênh/nhóm — xem trước 7 ngày, xếp vào ô trống kế tiếp." />
      <div style={{ display: "flex", gap: 8 }}>
        <input placeholder="Tên lịch" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="09:00,19:00" value={slots} onChange={(e) => setSlots(e.target.value)} style={{ width: 220 }} />
        <TactileButton onClick={() => create.mutate()} disabled={!name}>Tạo lịch</TactileButton>
      </div>
      {(list.data as { id: string; name: string; slots: string[] }[] ?? []).map((s) => (
        <div key={s.id} style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 12 }}>
          <b>{s.name}</b> · {s.slots.join(", ")} · <code>{s.id}</code>
          <TactileButton onClick={() => HedraService.previewSchedule(s.id).then(setPreview)}>Xem trước 7 ngày</TactileButton>
        </div>
      ))}
      {preview ? <pre style={{ fontSize: 12, overflow: "auto" }}>{JSON.stringify(preview, null, 2)}</pre> : null}
    </div>
  );
}
