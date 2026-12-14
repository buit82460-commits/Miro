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
  resolve(source: string): Promise<Record<string, unknown>> {
    return api.get<Record<string, unknown>>(
      `${PREFIX}/resolve?source=${encodeURIComponent(source)}`,
    );
  },
  platform(source: string): Promise<Record<string, unknown>> {
    return api.get<Record<string, unknown>>(
      `${PREFIX}/platform?source=${encodeURIComponent(source)}`,
    );
  },
  cancel(videoId: string, requestId?: string): Promise<PreviewOut> {
    return api.post<PreviewOut>(`${PREFIX}/cancel`, {
      video_id: videoId,
      request_id: requestId ?? newRequestId("fe-cancel"),
    });
  },
  submit(
    videoId: string,
    input: { title?: string; description?: string; tags?: string },
    requestId?: string,
  ): Promise<PreviewOut> {
    return api.post<PreviewOut>(`${PREFIX}/submit`, {
      video_id: videoId,
      title: input.title ?? "",
      description: input.description ?? "",
      tags: input.tags ?? "",
      request_id: requestId ?? newRequestId("fe-submit"),
    });
  },
  handoff(
    videoId: string,
    input: { title?: string; description?: string; tags?: string; transcript?: string; language?: string },
    requestId?: string,
  ): Promise<PreviewOut> {
    return api.post<PreviewOut>(`${PREFIX}/handoff`, {
      video_id: videoId,
      title: input.title ?? "",
      description: input.description ?? "",
      tags: input.tags ?? "",
      transcript: input.transcript ?? "",
      language: input.language ?? "vi",
      request_id: requestId ?? newRequestId("fe-handoff"),
    });
  },
  previewFrame(
    videoId: string,
    input: { overlay?: Record<string, unknown>; t?: number } = {},
    requestId?: string,
  ): Promise<PreviewOut> {
    return api.post<PreviewOut>(`${PREFIX}/preview/frame`, {
      video_id: videoId,
      overlay: input.overlay ?? {},
      t: input.t ?? 5,
      request_id: requestId ?? newRequestId("fe-preview-frame"),
    });
  },
  timelineOpen(videoId: string, requestId?: string): Promise<PreviewOut> {
    return api.post<PreviewOut>(`${PREFIX}/timeline/open`, {
      video_id: videoId,
      request_id: requestId ?? newRequestId("fe-timeline-open"),
    });
  },
  pipelineUnblock(videoId: string): Promise<PreviewOut> {
    return api.post<PreviewOut>(`${PREFIX}/pipeline/unblock`, {
      video_id: videoId,
    });
  },
  render(videoId: string, requestId?: string): Promise<PreviewOut> {
    return api.post<PreviewOut>(`${PREFIX}/render`, {
      video_id: videoId,
      request_id: requestId ?? newRequestId("fe-render"),
    });
  },
};
