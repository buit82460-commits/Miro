import { api } from "@/lib/api/http";

// Channels BE thật — clone Hedra /app/channels (nhóm kênh + soạn/lịch đăng).
// Post thật qua adapter duy nhất của platform (PLATFORM_RUNBOOK); mặc định dry-run.

const PREFIX = "/api";

export type Channel = {
  id: string;
  name: string;
  platform: string;
  account_id: string;
  group: string;
  profile_binding_id: string;
  is_default: boolean;
  status: string;
};

export type ChannelPost = {
  id: string;
  text: string;
  channel_ids: string[];
  media_sha: string;
  fingerprint: string;
  status: string;
  scheduled_at: number;
  created_at: number;
  approval: Record<string, unknown>;
};

export const ChannelsService = {
  list(group = ""): Promise<Channel[]> {
    const qs = group ? `?group=${encodeURIComponent(group)}` : "";
    return api.get<Channel[]>(`${PREFIX}/channels${qs}`);
  },
  create(input: { name: string; platform: string; account_id: string; group?: string }): Promise<Channel> {
    return api.post<Channel>(`${PREFIX}/channels`, input);
  },
  listGroups<T = unknown[]>(): Promise<T> {
    return api.get<T>(`${PREFIX}/channels/groups`);
  },
  remove(id: string): Promise<unknown> {
    return api.delete(`${PREFIX}/channels/${encodeURIComponent(id)}`);
  },
  disconnect(id: string): Promise<Channel> {
    return api.post<Channel>(`${PREFIX}/channels/${encodeURIComponent(id)}/disconnect`, {});
  },
  setGroup(id: string, group: string, color = "", emoji = ""): Promise<unknown> {
    return api.post(`${PREFIX}/channels/${encodeURIComponent(id)}/group`, { group, color, emoji });
  },
  listPosts(status = ""): Promise<ChannelPost[]> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return api.get<ChannelPost[]>(`${PREFIX}/channels/posts${qs}`);
  },
  createPost(input: { text: string; channel_ids: string[]; scheduled_at?: number; idempotency_key?: string; media_path?: string; media_sha?: string; mode?: string; targets?: Record<string, unknown>[] }): Promise<ChannelPost> {
    return api.post<ChannelPost>(`${PREFIX}/channels/posts`, input);
  },
  approve(id: string, revision = 0): Promise<ChannelPost> {
    return api.post<ChannelPost>(`${PREFIX}/channels/posts/${encodeURIComponent(id)}/approve`, {
      scope: "channels_post",
      revision,
    });
  },
  publish(id: string, allowPost = false): Promise<ChannelPost> {
    return api.post<ChannelPost>(`${PREFIX}/channels/posts/${encodeURIComponent(id)}/publish`, {
      allow_post: allowPost,
    });
  },
  reconcile(id: string): Promise<ChannelPost> {
    return api.post<ChannelPost>(`${PREFIX}/channels/posts/${encodeURIComponent(id)}/reconcile`);
  },
  runDue(): Promise<{ ran: string[]; kept: string[]; at: number }> {
    return api.post(`${PREFIX}/channels/run-due`, {});
  },
  browserLive(id: string, tabId = "", profileBindingId = ""): Promise<unknown> {
    return api.post(`${PREFIX}/channels/posts/${encodeURIComponent(id)}/browser-live`, {
      post_id: id,
      tab_id: tabId,
      profile_binding_id: profileBindingId,
    });
  },
};
