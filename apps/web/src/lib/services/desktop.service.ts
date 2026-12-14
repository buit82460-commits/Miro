import { api } from "@/lib/api/http";

// Desktop BE thật — routers/desktop.py (Notepad pilot qua act() boundary).
// Body bắt buộc job_id + worker + worker_epoch (xem ActRequest BE).
// BFF /api/desktop/** proxy qua beFetch; CLI_UNAVAILABLE -> BE 503 fail-closed.
const PREFIX = "/api/desktop";

export type DesktopInitInput = {
  job_id: string;
  holder?: string;
  base_dir?: string | null;
};

export type DesktopInitResult = {
  job_id: string;
  epoch: number;
  holder?: string;
  current_epoch?: number;
  [key: string]: unknown;
};

export type DesktopActInput = {
  job_id: string;
  worker: string;
  worker_epoch?: number;
  base_dir?: string | null;
  app?: string | null;
  window?: string | null;
  doc: string;
  action?: string;
  text?: string | null;
  control?: string;
};

export type DesktopActResult = {
  ok: boolean;
  result: unknown;
  [key: string]: unknown;
};

export type DesktopTransferInput = {
  job_id: string;
  new_holder: string;
  base_dir?: string | null;
};

export type DesktopTransferResult = {
  job_id: string;
  epoch?: number;
  holder?: string;
  [key: string]: unknown;
};

export const DesktopService = {
  // POST /desktop/init
  init(input: DesktopInitInput): Promise<DesktopInitResult> {
    return api.post<DesktopInitResult>(`${PREFIX}/init`, input);
  },

  // POST /desktop/act
  act(input: DesktopActInput): Promise<DesktopActResult> {
    return api.post<DesktopActResult>(`${PREFIX}/act`, input);
  },

  // POST /desktop/transfer
  transfer(input: DesktopTransferInput): Promise<DesktopTransferResult> {
    return api.post<DesktopTransferResult>(`${PREFIX}/transfer`, input);
  },
};
