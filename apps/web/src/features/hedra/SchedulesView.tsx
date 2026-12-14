"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactileInput, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

const preCls =
  "max-h-64 overflow-auto rounded-[12px] bg-[var(--ds-surface-cream)] border border-[var(--ds-border-hairline)] p-3 font-mono text-[11px] text-[var(--ds-ink-primary)] whitespace-pre-wrap break-all";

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
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader topic="automation" moduleColor="apricot" title="Lịch tự động" subtitle="Khung giờ cố định theo kênh/nhóm — xem trước 7 ngày, xếp vào ô trống kế tiếp." />
        <div className="flex flex-wrap gap-2">
          <div className="flex-1 min-w-[180px]">
            <TactileInput placeholder="Tên lịch" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="w-[220px] shrink-0">
            <TactileInput placeholder="09:00,19:00" value={slots} onChange={(e) => setSlots(e.target.value)} />
          </div>
          <TactileButton onClick={() => create.mutate()} disabled={!name}>Tạo lịch</TactileButton>
        </div>
        {(list.data as { id: string; name: string; slots: string[] }[] ?? []).map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] px-4 py-3 text-[13.5px] text-[var(--ds-ink-secondary)]">
            <b className="text-[var(--ds-ink-primary)]">{s.name}</b> · {s.slots.join(", ")} · <code className="font-mono">{s.id}</code>
            <TactileButton size="sm" onClick={() => HedraService.previewSchedule(s.id).then(setPreview)}>Xem trước 7 ngày</TactileButton>
          </div>
        ))}
        {preview ? <pre className={preCls}>{JSON.stringify(preview, null, 2)}</pre> : null}
      </div>
    </div>
  );
}
