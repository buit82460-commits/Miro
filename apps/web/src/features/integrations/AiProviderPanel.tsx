"use client";

import React, { useEffect, useState } from "react";
import { AiProviderService, type AiProviderPublic } from "@/lib/services/ai-provider.service";
import {
  TactileButton,
  TactileMetaChip,
  TactileSemanticBadge,
} from "@/features/design-system/components/TactileCommonComponents";

// Panel Settings AI Provider (BE-first, fail-closed).
// Key chỉ ở Backend — panel này chỉ đọc config public, không hiển thị/nhập plaintext key.
export function AiProviderPanel() {
  const [cfg, setCfg] = useState<AiProviderPublic | null>(null);
  const [presets, setPresets] = useState<Record<string, { label: string; baseURL: string; model: string; note: string }>>({});
  const [caps, setCaps] = useState<Record<string, unknown> | null>(null);
  const [testRes, setTestRes] = useState<Record<string, unknown> | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [note, setNote] = useState("");
  const [form, setForm] = useState({ provider: "custom", baseURL: "", model: "", tool_calling: true, streaming: true });

  const load = React.useCallback(async () => {
    setState("loading");
    try {
      const [c, p, cp] = await Promise.all([
        AiProviderService.get(),
        AiProviderService.presets(),
        AiProviderService.capabilities().catch(() => null),
      ]);
      setCfg(c);
      setPresets(p ?? {});
      setCaps(cp);
      setForm({
        provider: String(c.provider ?? "custom"),
        baseURL: String(c.baseURL ?? ""),
        model: String(c.model ?? ""),
        tool_calling: Boolean(c.tool_calling ?? true),
        streaming: Boolean(c.streaming ?? true),
      });
      setState("idle");
      setNote("");
    } catch (e) {
      setState("error");
      setNote(e instanceof Error ? e.message : "Không tải được config (BE offline?)");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    try {
      const out = await AiProviderService.update(form);
      setCfg(out);
      setNote("Đã lưu config (key nếu có vẫn chỉ nằm ở Backend).");
      const cp = await AiProviderService.capabilities().catch(() => null);
      setCaps(cp);
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Lưu thất bại");
    }
  };

  const test = async () => {
    try {
      const out = await AiProviderService.test();
      setTestRes(out as unknown as Record<string, unknown>);
    } catch (e) {
      setTestRes({ ok: false, error: e instanceof Error ? e.message : "Test thất bại" });
    }
  };

  return (
    <div className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[14px] font-extrabold text-[#1D1C27]">AI Provider (Backend-owned)</span>
        <div className="flex items-center gap-1.5">
          {cfg?.key_configured ? (
            <TactileSemanticBadge tone="success">Key: đã cấu hình (BE)</TactileSemanticBadge>
          ) : (
            <TactileSemanticBadge tone="warning">Key: chưa cấu hình — PROVIDER_NOT_CONFIGURED</TactileSemanticBadge>
          )}
          <TactileButton variant="tactile-pill" size="xs" onClick={() => void load()}>
            Tải lại
          </TactileButton>
        </div>
      </div>

      {state === "error" && (
        <p className="text-[12px] font-bold text-[#B52E2E]">
          Chưa nối được BE (kiểm tra BE :8770 / NEXT_PUBLIC_API_BASE). {note}
        </p>
      )}
      {cfg?.key_warning ? (
        <p className="text-[12px] font-bold text-[#8A6D1B]">Cảnh báo key: {String(cfg.key_warning)}</p>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <label className="text-[12px] font-bold text-[#4E4A40] space-y-1">
          Provider
          <select
            value={form.provider}
            onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
            className="w-full rounded-lg border border-[#CFC4B0] bg-white px-2 py-1.5 text-[12.5px]"
          >
            {Object.entries(presets).map(([k, p]) => (
              <option key={k} value={k}>{p.label}</option>
            ))}
            {!presets[form.provider] && <option value={form.provider}>{form.provider}</option>}
          </select>
        </label>
        <label className="text-[12px] font-bold text-[#4E4A40] space-y-1">
          Model
          <input
            value={form.model}
            onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
            placeholder="gpt-4o-mini"
            className="w-full rounded-lg border border-[#CFC4B0] bg-white px-2 py-1.5 text-[12.5px]"
          />
        </label>
        <label className="md:col-span-2 text-[12px] font-bold text-[#4E4A40] space-y-1">
          Base URL (OpenAI-compatible)
          <input
            value={form.baseURL}
            onChange={(e) => setForm((f) => ({ ...f, baseURL: e.target.value }))}
            placeholder="https://api.openai.com/v1"
            className="w-full rounded-lg border border-[#CFC4B0] bg-white px-2 py-1.5 text-[12.5px] font-mono"
          />
        </label>
      </div>

      {presets[form.provider]?.note ? (
        <p className="text-[11.5px] text-[#4E4A40]">Preset: {presets[form.provider].note}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <TactileButton variant="warm-bronze" size="xs" onClick={() => void save()}>
          Lưu config (PUT)
        </TactileButton>
        <TactileButton variant="tactile-pill" size="xs" onClick={() => void test()}>
          Test kết nối
        </TactileButton>
        {testRes && (
          <TactileMetaChip
            label="Test"
            value={testRes.ok ? `OK${testRes.latency_ms ? ` · ${String(testRes.latency_ms)}ms` : ""}` : `FAIL · ${String(testRes.error ?? "unknown")}`}
            highlight={!testRes.ok}
          />
        )}
      </div>

      {caps && (
        <div className="pt-1 border-t border-[#DED6C6] flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-extrabold uppercase text-[#6E582C]">Capabilities:</span>
          {caps.ok ? (
            <TactileMetaChip
              label={String(caps.provider ?? "provider")}
              value={JSON.stringify(caps.capabilities ?? {})}
            />
          ) : (
            <TactileMetaChip label="Probe" value={String(caps.error ?? "unavailable")} highlight />
          )}
          {typeof caps.note === "string" && <span className="text-[11px] text-[#4E4A40]">{caps.note}</span>}
        </div>
      )}
    </div>
  );
}
