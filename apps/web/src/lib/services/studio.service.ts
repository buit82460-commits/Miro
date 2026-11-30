import { api } from "@/lib/api/http";

// Service cho Studio Create → timeline ops → preview/export qua BFF /api/studio/*
// (passthrough BE successor 181ebd2). BE sở hữu state; FE không bịa project/op/receipt.
const PREFIX = "/api/studio";

export type StudioProjectOut = {
  video_id: string;
  title: string;
  message?: string;
  project?: Record<string, unknown>;
  signature?: string;
  idempotent_replay?: boolean;
  revision?: number;
};

export type TimelineOpOut = {
  video_id: string;
  message?: string;
  timeline?: unknown;
  signature?: string;
  revision?: number;
};

export type PreviewOut = {
  video_id: string;
  status: string;
  message?: string;
  output?: string;
  render_id?: string;
  error?: { code?: string; message?: string } | null;
};

function newRequestId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const StudioService = {
  newRequestId,
  createProject(title: string, requestId?: string): Promise<StudioProjectOut> {
    return api.post<StudioProjectOut>(`${PREFIX}/project`, {
      title,
      request_id: requestId ?? newRequestId("fe-studio"),
    });
  },
  timelineOp(videoId: string, op: Record<string, unknown>, requestId?: string): Promise<TimelineOpOut> {
    return api.post<TimelineOpOut>(`${PREFIX}/timeline/op`, {
      video_id: videoId,
      op,
      request_id: requestId ?? newRequestId("fe-timeline"),
    });
  },
  undo(videoId: string, requestId?: string): Promise<TimelineOpOut> {
    return api.post<TimelineOpOut>(`${PREFIX}/timeline/undo`, {
      video_id: videoId,
      request_id: requestId ?? newRequestId("fe-undo"),
    });
  },
  redo(videoId: string, requestId?: string): Promise<TimelineOpOut> {
    return api.post<TimelineOpOut>(`${PREFIX}/timeline/redo`, {
      video_id: videoId,
      request_id: requestId ?? newRequestId("fe-redo"),
    });
  },
  previewLive(videoId: string, requestId?: string): Promise<PreviewOut> {
    return api.post<PreviewOut>(`${PREFIX}/preview/live`, {
      video_id: videoId,
      request_id: requestId ?? newRequestId("fe-preview"),
    });
  },
  exportPlan(videoId: string, requestId?: string): Promise<PreviewOut> {
    return api.post<PreviewOut>(`${PREFIX}/export/plan`, {
      video_id: videoId,
      request_id: requestId ?? newRequestId("fe-export"),
    });
  },
};
