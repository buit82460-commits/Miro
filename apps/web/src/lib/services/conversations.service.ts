import { api } from "@/lib/api/http";

// Service cho AI Workspace Slice 05: hội thoại BE thật qua BFF /api/conversations/*.
// BE sở hữu state (conversations.db); FE chỉ đọc + gọi. Không lưu key/secret trên FE.
const PREFIX = "/api/conversations";

export type BeConversation = {
  id: string;
  title: string;
  account_id?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
};

export type BeMessageOut = {
  message_id?: string;
  turn_id: string;
  accepted?: boolean;
  [key: string]: unknown;
};

export type BeTurn = {
  turn_id?: string;
  id?: string;
  status: string;
  tool?: string;
  revision?: number;
  asset_id?: string;
  task_ids?: string[];
  budget?: unknown;
  synthesis?: Record<string, unknown>;
  error?: string | { code?: string; message?: string } | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
};

export type BeMessage = {
  id: string;
  conversation_id: string;
  turn_id: string;
  role: string;
  body: string;
  task_id?: string;
  created_at?: string;
  [key: string]: unknown;
};

export type BeConversationHistory = {
  conversation: BeConversation;
  messages: BeMessage[];
  turns: BeTurn[];
  [key: string]: unknown;
};
export type BeApproval = {
  id?: string;
  conversation_id?: string;
  item?: number;
  scope?: string;
  revision?: number;
  status?: string;
  [key: string]: unknown;
};
export type SseEvent = {
  seq: number;
  type: string;
  data: Record<string, unknown>;
};

export const ConversationsService = {
  list(limit = 20): Promise<BeConversation[]> {
    return api.get<BeConversation[]>(`${PREFIX}?limit=${limit}`);
  },
  create(input: { title?: string; account_id?: string }): Promise<BeConversation> {
    return api.post<BeConversation>(PREFIX, input);
  },
  history(convId: string, limit = 200): Promise<BeConversationHistory> {
    return api.get<BeConversationHistory>(`${PREFIX}/${encodeURIComponent(convId)}?limit=${limit}`);
  },
  postMessage(convId: string, input: { message: string; account_id?: string; task_ref?: string }): Promise<BeMessageOut> {
    return api.post<BeMessageOut>(`${PREFIX}/${encodeURIComponent(convId)}/messages`, input);
  },
  getTurn(convId: string, turnId: string): Promise<BeTurn> {
    return api.get<BeTurn>(`${PREFIX}/${encodeURIComponent(convId)}/turns/${encodeURIComponent(turnId)}`);
  },
  followUp(convId: string, input: { message: string; ref_turn_id: string }): Promise<BeMessageOut> {
    return api.post<BeMessageOut>(`${PREFIX}/${encodeURIComponent(convId)}/follow-up`, input);
  },
  stopTurn(convId: string, turnId: string): Promise<unknown> {
    return api.post(`${PREFIX}/${encodeURIComponent(convId)}/turns/${encodeURIComponent(turnId)}/stop`, {});
  },
  stopAll(convId: string): Promise<unknown> {
    return api.post(`${PREFIX}/${encodeURIComponent(convId)}/stop-all`, { confirm: true });
  },
  approve(convId: string, input: { item?: number; scope?: string; revision?: number }): Promise<BeApproval> {
    return api.post<BeApproval>(`${PREFIX}/${encodeURIComponent(convId)}/approve`, {
      item: input.item ?? 0,
      scope: input.scope ?? "library",
      revision: input.revision ?? 1,
    });
  },
  revoke(convId: string, item = 0): Promise<{ revoked: boolean }> {
    return api.post<{ revoked: boolean }>(`${PREFIX}/${encodeURIComponent(convId)}/revoke`, { item });
  },
  streamUrl(convId: string, turnId: string, afterSeq = 0): string {
    return `${PREFIX}/${encodeURIComponent(convId)}/turns/${encodeURIComponent(turnId)}/stream?after_seq=${afterSeq}`;
  },
};
