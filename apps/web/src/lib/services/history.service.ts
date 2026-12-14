import { api } from "@/lib/api/http";

// History/coord — BE sở hữu state qua BFF /api/history/* (history/router.py).
// claim: O_EXCL, thua nhận 409 UNRECONCILED_ATTEMPT; mutate cần worker+epoch đúng.
const PREFIX = "/api/history";

export type HistoryClaimInput = {
  task_id: string;
  holder?: string;
  session_id?: string;
  workstream?: string;
  branch?: string;
  commit?: string;
};

export type HistoryMutateInput = {
  worker?: string;
  epoch?: number;
  state?: string | null;
  heartbeat?: boolean;
  transfer_to?: string | null;
  checkpoint?: Record<string, unknown> | null;
};

export type HistoryClaimResult = {
  task_id: string;
  epoch: number;
  holder: string;
  state: string;
  [key: string]: unknown;
};

export const HistoryService = {
  claim<T = HistoryClaimResult>(input: HistoryClaimInput): Promise<T> {
    return api.post<T>(`${PREFIX}`, input);
  },
  mutate<T = HistoryClaimResult>(taskId: string, input: HistoryMutateInput): Promise<T> {
    return api.post<T>(`${PREFIX}/task/${encodeURIComponent(taskId)}`, input);
  },
  getDay<T = unknown>(date?: string, limit?: number): Promise<T> {
    const q = new URLSearchParams();
    if (date) q.set("date", date);
    if (limit !== undefined) q.set("limit", String(limit));
    const s = q.toString();
    return api.get<T>(`${PREFIX}${s ? `?${s}` : ""}`);
  },
  getTask<T = unknown>(taskId: string): Promise<T> {
    return api.get<T>(`${PREFIX}/task/${encodeURIComponent(taskId)}`);
  },
};
