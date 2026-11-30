import { useRef } from "react";

// Idempotency key ổn định cho mutation BE (FE-A).
// BE dedupe theo fingerprint(request_id + nội dung); dùng key ngẫu nhiên mỗi
// lần bấm sẽ tạo task trùng khi user double-click / retry sau lỗi mạng.
// Quy tắc: 1 key mỗi "ý định submit" — giữ trong ref cho tới khi submit
// thành công, rồi mới xoay key mới. Không dùng Date.now() làm key.

export function newIdemKey(prefix = "fe"): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.floor(Math.random() * 1e9).toString(36);
  return `${prefix}-${rand}`;
}

export function useIdemKey(prefix = "fe"): { current: () => string; rotate: () => string } {
  const ref = useRef<string>(newIdemKey(prefix));
  return {
    current: () => ref.current,
    rotate: () => {
      ref.current = newIdemKey(prefix);
      return ref.current;
    },
  };
}

// Poll backoff khi tab ẩn (FE-A / F-POLL-01): refetchInterval động —
// tab ẩn thì giãn poll để không spam BE, hiện lại thì về nhịp cũ.
export function visiblePollInterval(baseMs: number, hiddenMs = 30000): number | false {
  if (typeof document !== "undefined" && document.visibilityState === "hidden") {
    return hiddenMs;
  }
  return baseMs;
}
