"use client";

import React, { useEffect, useState } from "react";
import { ConversationsService, type BeConversation, type BeConversationHistory } from "@/lib/services/conversations.service";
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
  const [followRef, setFollowRef] = useState<string>("");
  const [hist, setHist] = useState<BeConversationHistory | null>(null);
  const [apprScope, setApprScope] = useState("library");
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

  // Persisted history: nạp khi đổi conversation (reload-safe, BE-owned).
  useEffect(() => {
    if (!convId) {
      setHist(null);
      return;
    }
    let cancelled = false;
    ConversationsService.history(convId, 200)
      .then((h) => {
        if (!cancelled) {
          setHist(h);
          const turns = Array.isArray(h.turns) ? h.turns : [];
          const lastActive = turns.find(
            (t) => !["completed", "failed", "cancelled", "stopped"].includes(String(t.status)),
          );
          if (lastActive) setTurnId(String(lastActive.turn_id ?? lastActive.id ?? ""));
          else setTurnId(null);
        }
      })
      .catch(() => {
        if (!cancelled) setHist(null);
      });
    return () => {
      cancelled = true;
    };
  }, [convId]);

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

  const followUp = async () => {
    const msg = text.trim();
    // ref_turn_id: ưu tiên turn user chọn, fallback turn SSE hiện tại.
    const ref = followRef || turnId || "";
    if (!msg || !convId || !ref || state === "sending") return;
    setState("sending");
    try {
      const out = await ConversationsService.followUp(convId, { message: msg.slice(0, 4000), ref_turn_id: ref });
      setTurnId(String(out.turn_id));
      setText("");
      setFollowRef("");
      setState("idle");
      setNote(`Đã nhận follow-up (turn ${String(out.turn_id).slice(0, 8)}…, ref ${ref.slice(0, 8)}…) — đang stream.`);
    } catch (e) {
      setState("idle");
      setNote(e instanceof Error ? e.message : "Gửi follow-up thất bại");
    }
  };

  const doApprove = async () => {
    // Gắn operation thật: BE grant theo conv namespace, revision=1.
    if (!convId || !turnId) return;
    try {
      await ConversationsService.approve(convId, {
        item: 0,
        scope: apprScope || "library",
        revision: 1,
      });
      setNote(`Đã duyệt (turn ${turnId.slice(0, 8)}…, scope ${apprScope}) — Agent Loop được dispatch tool mutating.`);
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Duyệt thất bại");
    }
  };

  const doRevoke = async () => {
    if (!convId) return;
    try {
      await ConversationsService.revoke(convId, 0);
      setNote("Đã thu hồi approval.");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Thu hồi thất bại");
    }
  };

  const stopAll = async () => {
    if (!convId) return;
    try {
      await ConversationsService.stopAll(convId);
      setNote("Đã gửi stop-all turns.");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Stop-all thất bại");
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

      {/* Persisted history (BE-owned, reload-safe) */}
      {hist && Array.isArray(hist.messages) && hist.messages.length > 0 && (
        <div className="pt-1 border-t border-[#DED6C6] space-y-1.5">
          <span className="text-[11px] font-extrabold uppercase text-[#6E582C]">
            Lịch sử BE ({hist.messages.length} tin)
          </span>
          <div className="max-h-[220px] overflow-y-auto space-y-1">
            {hist.messages.map((m) => (
              <div
                key={String(m.id)}
                className="rounded-lg bg-white border border-[#DED6C6] px-2 py-1 text-[11.5px]"
              >
                <span
                  className={`font-mono font-bold ${m.role === "user" ? "text-[#1D6F42]" : "text-[#6E582C]"}`}
                >
                  [{m.role}]
                </span>{" "}
                <span className="text-[#4E4A40]">{String(m.body ?? "").slice(0, 300)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Follow-up: gửi message tham chiếu turn trước */}
      {convId && (
        <div className="flex items-center gap-2">
          <input
            value={followRef}
            onChange={(e) => setFollowRef(e.target.value)}
            placeholder="ref_turn_id (để trống = dùng turn hiện tại)…"
            className="w-[220px] rounded-lg border border-[#CFC4B0] bg-white px-2 py-1.5 text-[11.5px] font-mono"
          />
          <TactileButton
            variant="tactile-pill"
            size="xs"
            disabled={!convId || !text.trim() || (!followRef && !turnId)}
            onClick={() => void followUp()}
          >
            Follow-up
          </TactileButton>
          <TactileButton variant="tactile-pill" size="xs" onClick={() => void stopAll()}>
            Stop all
          </TactileButton>
        </div>
      )}

      {/* Approval / Revoke: shared authorization boundary (TaskService store).
          Phải duyệt trước khi Agent Loop dispatch tool mutating.
          Approve gắn turn hiện tại (operation thật), không invent approval state. */}
      {convId && (
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#DED6C6]">
          <span className="text-[11px] font-extrabold uppercase text-[#6E582C]">Phê duyệt</span>
          <TactileButton
            variant="warm-bronze"
            size="xs"
            disabled={!turnId}
            title={turnId ? `Duyệt scope ${apprScope} cho turn ${turnId}` : "Chưa có turn để duyệt"}
            onClick={() => void doApprove()}
          >
            Duyệt turn hiện tại
          </TactileButton>
          <TactileButton variant="tactile-pill" size="xs" onClick={() => void doRevoke()}>
            Thu hồi
          </TactileButton>
          <select
            value={apprScope}
            onChange={(e) => setApprScope(e.target.value)}
            className="rounded-lg border border-[#CFC4B0] bg-white px-2 py-1.5 text-[11.5px]"
            title="Permission scope (BE: library/edit/workflow)"
          >
            <option value="library">library</option>
            <option value="edit">edit</option>
            <option value="workflow">workflow</option>
          </select>
          {turnId && (
            <span className="text-[11px] text-[#4E4A40]">
              turn <b className="font-mono">{turnId.slice(0, 8)}…</b> · BE tự gán item=turn index, revision=1
            </span>
          )}
        </div>
      )}

      {turnId && (
        <div className="pt-1 border-t border-[#DED6C6] space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold uppercase text-[#6E582C]">Agent Execution Timeline</span>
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
            {stream.events.map((ev) => {
              const d = (ev.data ?? {}) as Record<string, unknown>;
              const isTool = /^tool\./.test(ev.type);
              const tone =
                ev.type === "tool.completed" ? "text-[#1D6F42]"
                : /failed|denied|error/.test(ev.type) ? "text-[#B52E2E]"
                : ev.type === "tool.cancelled" ? "text-[#8A6D1B]"
                : "text-[#6E582C]";
              return (
                <div key={ev.seq} className="rounded-lg bg-white border border-[#DED6C6] px-2 py-1 text-[11.5px]">
                  <span className={`font-mono font-bold ${tone}`}>#{ev.seq} {ev.type}</span>
                  {isTool && (
                    <span className="text-[#1D1C27]">
                      {" "}· tool <b className="font-mono">{String(d.tool ?? "")}</b>
                      {d.revision !== undefined && <> · rev <b className="font-mono">{String(d.revision)}</b></>}
                      {d.asset_id ? <> · asset <b className="font-mono">{String(d.asset_id).slice(0, 12)}…</b></> : null}
                      {d.error ? <> · <span className="text-[#B52E2E]">{String(d.error)}</span></> : null}
                    </span>
                  )}
                  {!isTool && (
                    <span className="text-[#4E4A40]"> · {JSON.stringify(ev.data).slice(0, 200)}</span>
                  )}
                </div>
              );
            })}
            {stream.events.length === 0 && (
              <p className="text-[11.5px] text-[#4E4A40]">Chờ event đầu tiên từ SSE… (replay từ after_seq=0)</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
