import { api } from "@/lib/api/http";

// Hedra full-site BE — /api/hedra/* (schedules/inbox/ai/whatsapp/media/billing).
const PREFIX = "/api/hedra";

export const HedraService = {
  // schedules
  createSchedule(input: Record<string, unknown>) {
    return api.post(`${PREFIX}/schedules`, input);
  },
  listSchedules<T = unknown[]>(): Promise<T> {
    return api.get<T>(`${PREFIX}/schedules`);
  },
  previewSchedule<T = unknown>(id: string): Promise<T> {
    return api.get<T>(`${PREFIX}/schedules/${encodeURIComponent(id)}/preview`);
  },
  nextSlot<T = unknown>(id: string): Promise<T> {
    return api.get<T>(`${PREFIX}/schedules/${encodeURIComponent(id)}/next-slot`);
  },
  enableSchedule(id: string, enabled = true) {
    return api.post(`${PREFIX}/schedules/${encodeURIComponent(id)}/enable`, { enabled });
  },
  // inbox
  addThread(input: { channel: string; peer: string; kind?: string; snippet?: string }) {
    return api.post(`${PREFIX}/inbox/threads`, input);
  },
  listThreads<T = unknown[]>(): Promise<T> {
    return api.get<T>(`${PREFIX}/inbox/threads`);
  },
  replyThread(id: string, text: string, byHuman = false) {
    return api.post(`${PREFIX}/inbox/threads/${encodeURIComponent(id)}/reply`, {
      text,
      by_human: byHuman,
    });
  },
  handoff(id: string, reason = "") {
    return api.post(`${PREFIX}/inbox/threads/${encodeURIComponent(id)}/handoff`, { reason });
  },
  getBlocklist<T = { items: string[] }>(): Promise<T> {
    return api.get<T>(`${PREFIX}/inbox/blocklist`);
  },
  setBlocklist(items: string[]) {
    return api.put(`${PREFIX}/inbox/blocklist`, { items });
  },
  // ai
  getAiConfig<T = unknown>(): Promise<T> {
    return api.get<T>(`${PREFIX}/ai/config`);
  },
  putAiConfig(input: Record<string, unknown>) {
    return api.put(`${PREFIX}/ai/config`, input);
  },
  testChat(input: { comment: string; name?: string }) {
    return api.post(`${PREFIX}/ai/test-chat`, input);
  },
  listAiTests<T = unknown[]>(): Promise<T> {
    return api.get<T>(`${PREFIX}/ai/tests`);
  },
  // whatsapp
  waStatus<T = unknown>(): Promise<T> {
    return api.get<T>(`${PREFIX}/whatsapp/status`);
  },
  waConnect(phone_number: string) {
    return api.post(`${PREFIX}/whatsapp/connect`, { phone_number });
  },
  waTakeover(reason = "") {
    return api.post(`${PREFIX}/whatsapp/takeover`, { reason });
  },
  waResume() {
    return api.post(`${PREFIX}/whatsapp/resume`, {});
  },
  // media
  mediaSources<T = unknown[]>(): Promise<T> {
    return api.get<T>(`${PREFIX}/media/sources`);
  },
  mediaCheck(input: { text: string; duration_s?: number; size_mb?: number }) {
    return api.post(`${PREFIX}/media/check`, input);
  },
  mediaRegister(input: { filename: string; size_mb: number; plan?: string; source?: string }) {
    return api.post(`${PREFIX}/media/register`, input);
  },
  // billing
  plans<T = unknown[]>(): Promise<T> {
    return api.get<T>(`${PREFIX}/billing/plans`);
  },
  addons<T = unknown[]>(): Promise<T> {
    return api.get<T>(`${PREFIX}/billing/addons`);
  },
  currentPlan<T = unknown>(): Promise<T> {
    return api.get<T>(`${PREFIX}/billing/current`);
  },
  choosePlan(plan_id: string) {
    return api.post(`${PREFIX}/billing/choose`, { plan_id });
  },
  createKey(label = "") {
    return api.post(`${PREFIX}/billing/keys`, { label });
  },
  listKeys<T = unknown[]>(): Promise<T> {
    return api.get<T>(`${PREFIX}/billing/keys`);
  },
  revokeKey(id: string) {
    return api.post(`${PREFIX}/billing/keys/${encodeURIComponent(id)}/revoke`, {});
  },
  quota<T = unknown>(): Promise<T> {
    return api.get<T>(`${PREFIX}/billing/quota`);
  },
  oauthStart(platform: string, redirect_uri = "") {
    return api.post(`${PREFIX}/oauth/start`, { platform, redirect_uri });
  },
  oauthCallback(input: { state: string; code: string; account_id?: string }) {
    return api.post(`${PREFIX}/oauth/callback`, input);
  },
  oauthLinks<T = unknown[]>(): Promise<T> {
    return api.get<T>(`${PREFIX}/oauth/links`);
  },
  webhookEvents<T = unknown[]>(limit = 50): Promise<T> {
    return api.get<T>(`${PREFIX}/webhook/events?limit=${limit}`);
  },
  bulkUpload(input: { filenames: string[]; size_mb: number; channel_ids: string[]; mode?: string; schedule_id?: string; plan?: string }) {
    return api.post(`${PREFIX}/media/bulk`, input);
  },
  toolTemplates<T = unknown[]>(): Promise<T> {
    return api.get<T>(`${PREFIX}/tools/templates`);
  },
  chatLink(input: { kind: string; handle: string; text?: string }) {
    return api.post(`${PREFIX}/tools/chat-link`, input);
  },
  verifyApiKey(input: { key_id: string; prefix?: string }) {
    return api.post(`${PREFIX}/api-auth/verify`, input);
  },
};
