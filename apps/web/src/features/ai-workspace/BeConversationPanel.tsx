"use client";

import React, { useEffect, useState } from "react";
import { ConversationsService, type BeConversation } from "@/lib/services/conversations.service";
import { useTurnStream } from "@/hooks/data/useTurnStream";
import {
  TactileButton,
  TactileMetaChip,
  TactileSemanticBadge,
} from "@/features/design-system/components/TactileCommonComponents";

// Panel hội thoại BE-thật cho AI Workspace (Slice 05).
// Thay mock seedData: list/create BE → POST messages (message.accepted) → SSE replay after_seq.
// Data-honesty: PROVIDER_NOT_CONFIGURED / turn.failed render banner, không fake-success.
export function BeConversationPanel() {
  const [convs, setConvs] = useState<BeConversation[]>([]);
  const [convId, setConvId] = useState<string | null>(null);
  const [turnId, setTurnId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "sending" | "error">("idle");
  const [note, setNote] = useState("");
  const stream = useTurnStream(convId, turnId);

  const load = React.useCallback(async () => {
    setState("loading");
    try {
      const list = await ConversationsService.list(20);
      setConvs(Array.isArray(list) ? list : []);
      setState("idle");
      setNote("");
      if (!convId && Array.isArray(list) && list.length > 0) setConvId(String(list[0].id));
    } catch (e) {
      setState("error");
      setNote(e instanceof Error ? e.message : "Không tải được hội thoại (BE offline?)");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    try {
      const c = await ConversationsService.create({ title: `Phiên Workspace ${new Date().toLocaleString("vi-VN")}` });
      setConvs((p) => [c, ...p]);
      setConvId(String(c.id));
      setTurnId(null);
      setNote("");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Tạo hội thoại thất bại");
    }
  };

  const send = async () => {
    const msg = text.trim();
    if (!msg || !convId || state === "sending") return;
    setState("sending");
    try {
      const out = await ConversationsService.postMessage(convId, { message: msg.slice(0, 4000) });
      setTurnId(String(out.turn_id));
      setText("");
      setState("idle");
      setNote(`Đã nhận message (turn ${String(out.turn_id).slice(0, 8)}…) — đang stream kết quả.`);
    } catch (e) {
      setState("idle");
      setNote(e instanceof Error ? e.message : "Gửi thất bại");
    }
  };

  const isProviderMissing =
    stream.turnError === "PROVIDER_NOT_CONFIGURED" ||
    /PROVIDER_NOT_CONFIGURED/.test(note);

  return (
    <div className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-extrabold text-[#1D1C27]">
          Hội thoại BE-thật {convs.length > 0 && <TactileMetaChip label="BE" value={`${convs.length} phiên`} />}
        </span>
        <div className="flex items-center gap-1.5">
          <TactileButton variant="tactile-pill" size="xs" onClick={() => void load()}>
            Tải lại
          </TactileButton>
          <TactileButton variant="warm-bronze" size="xs" onClick={() => void create()}>
            + Phiên mới (BE)
          </TactileButton>
        </div>
      </div>

      {state === "error" && (
        <p className="text-[12px] font-bold text-[#B52E2E]">
          Chưa nối được BE (kiểm tra BE :8770 / NEXT_PUBLIC_API_BASE). {note}
        </p>
      )}

      {isProviderMissing && (
        <div className="rounded-lg bg-[#FFF7E6] border border-[#E3B341] px-3 py-2 text-[12px] text-[#6B4E00]">
          <b>Chưa cấu hình AI Provider (PROVIDER_NOT_CONFIGURED).</b> Message đã được nhận nhưng turn
          không thể chạy. Mở tab <b>AI Models & Providers → AI Provider (Backend-owned)</b> để PUT config
          + Test kết nối, rồi gửi follow-up.
        </div>
      )}

      {convs.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-[96px] overflow-y-auto">
          {convs.map((c) => (
            <button
              key={String(c.id)}
              type="button"
              onClick={() => {
                setConvId(String(c.id));
                setTurnId(null);
              }}
              className={`px-2.5 py-1 rounded-full border text-[11.5px] font-bold cursor-pointer ${
                convId === String(c.id)
                  ? "bg-[#1D1C27] text-white border-[#1D1C27]"
                  : "bg-white text-[#4E4A40] border-[#CFC4B0]"
              }`}
            >
              {String(c.title || c.id).slice(0, 32)}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder={convId ? "Nhắn BE-thật (Enter để gửi)..." : "Tạo phiên BE trước khi nhắn..."}
          disabled={!convId}
          className="flex-1 rounded-lg border border-[#CFC4B0] bg-white px-2.5 py-1.5 text-[12.5px] disabled:opacity-50"
        />
        <TactileButton variant="warm-bronze" size="xs" disabled={!convId || !text.trim()} onClick={() => void send()}>
          {state === "sending" ? "Đang gửi…" : "Gửi BE"}
        </TactileButton>
      </div>

      {note && state !== "error" && (
        <p className="text-[11.5px] font-bold text-[#4E4A40]">{note}</p>
      )}

      {turnId && (
        <div className="pt-1 border-t border-[#DED6C6] space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold uppercase text-[#6E582C]">Turn stream</span>
            <TactileSemanticBadge tone={stream.status === "error" ? "warning" : "info"}>
              {stream.status} · seq {stream.lastSeq}
            </TactileSemanticBadge>
            {stream.turnStatus && <TactileMetaChip label="Turn" value={stream.turnStatus} />}
            {stream.turnError && <TactileMetaChip label="Lỗi" value={stream.turnError} highlight />}
            {(stream.status === "error" || stream.status === "closed") && (
              <TactileButton variant="tactile-pill" size="xs" onClick={stream.reconnect}>
                Reconnect (after_seq={stream.lastSeq})
              </TactileButton>
            )}
            <TactileButton
              variant="tactile-pill"
              size="xs"
              onClick={() => convId && turnId && void ConversationsService.stopTurn(convId, turnId).then(() => setNote("Đã gửi stop turn."))}
            >
              Stop turn
            </TactileButton>
          </div>
          <div className="max-h-[180px] overflow-y-auto space-y-1">
            {stream.events.map((ev) => (
              <div key={ev.seq} className="rounded-lg bg-white border border-[#DED6C6] px-2 py-1 text-[11.5px]">
                <span className="font-mono font-bold text-[#6E582C]">#{ev.seq} {ev.type}</span>
                <span className="text-[#4E4A40]"> · {JSON.stringify(ev.data).slice(0, 200)}</span>
              </div>
            ))}
            {stream.events.length === 0 && (
              <p className="text-[11.5px] text-[#4E4A40]">Chờ event đầu tiên từ SSE… (replay từ after_seq=0)</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
