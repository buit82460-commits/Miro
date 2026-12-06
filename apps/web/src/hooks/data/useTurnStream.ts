"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ConversationsService, type SseEvent } from "@/lib/services/conversations.service";

// SSE client cho turn: EventSource + replay after_seq + dedup theo seq.
// Data-honesty: PROVIDER_NOT_CONFIGURED / turn.failed render banner trung thực,
// không fake-success, không tự retry POST.
export type TurnStreamState = {
  events: SseEvent[];
  status: "idle" | "connecting" | "open" | "closed" | "error";
  lastSeq: number;
  turnStatus: string | null;
  turnError: string | null;
};

const TERMINAL = new Set(["turn.completed", "turn.failed", "turn.stopped", "message.accepted"]);

export function useTurnStream(convId: string | null, turnId: string | null) {
  const [state, setState] = useState<TurnStreamState>({
    events: [],
    status: "idle",
    lastSeq: 0,
    turnStatus: null,
    turnError: null,
  });
  const seenRef = useRef<Set<number>>(new Set());
  const esRef = useRef<EventSource | null>(null);

  const connect = useCallback(
    (afterSeq: number) => {
      if (!convId || !turnId) return;
      esRef.current?.close();
      setState((s) => ({ ...s, status: "connecting" }));
      const es = new EventSource(ConversationsService.streamUrl(convId, turnId, afterSeq));
      esRef.current = es;

      const push = (seq: number, type: string, raw: string) => {
        if (seenRef.current.has(seq)) return;
        seenRef.current.add(seq);
        let data: Record<string, unknown> = {};
        try {
          data = JSON.parse(raw) as Record<string, unknown>;
        } catch {
          data = { _raw: raw };
        }
        setState((s) => ({
          ...s,
          status: "open",
          lastSeq: Math.max(s.lastSeq, seq),
          turnStatus: TERMINAL.has(type) ? type : s.turnStatus,
          turnError:
            type === "turn.failed"
              ? String((data as { error?: unknown }).error ?? "TURN_FAILED")
              : s.turnError,
          events: [...s.events, { seq, type, data }],
        }));
        if (TERMINAL.has(type)) es.close();
      };

      es.onmessage = (ev: MessageEvent) => {
        const seq = Number((ev as MessageEvent & { lastEventId?: string }).lastEventId ?? 0) || 0;
        push(seq, "message", ev.data as string);
      };
      // BE dùng event: <type> — lắng nghe các type terminal + delta phổ biến.
      for (const t of [...TERMINAL, "text.delta", "tool.call", "tool.result"]) {
        es.addEventListener(t, (ev) => {
          const e = ev as MessageEvent;
          const seq =
            Number((e as MessageEvent & { lastEventId?: string }).lastEventId ?? 0) || 0;
          push(seq, t, e.data as string);
        });
      }
      es.onerror = () => {
        setState((s) => ({ ...s, status: s.events.length ? "open" : "error" }));
        es.close();
      };
    },
    [convId, turnId],
  );

  useEffect(() => {
    seenRef.current = new Set();
    setState({ events: [], status: "idle", lastSeq: 0, turnStatus: null, turnError: null });
    if (convId && turnId) connect(0);
    return () => esRef.current?.close();
  }, [convId, turnId, connect]);

  const reconnect = useCallback(() => {
    setState((s) => {
      connect(s.lastSeq);
      return s;
    });
  }, [connect]);

  return { ...state, reconnect };
}
