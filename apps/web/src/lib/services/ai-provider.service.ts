import { api } from "@/lib/api/http";

// Service cho AI Provider Settings (Slice 05): config public + test + capabilities.
// Key chỉ ở Backend — FE không bao giờ nhận/gửi plaintext key qua các endpoint này.
const PREFIX = "/api/settings/ai-provider";

export type AiProviderPublic = {
  provider?: string;
  baseURL?: string;
  model?: string;
  tool_calling?: boolean;
  streaming?: boolean;
  key_configured?: boolean;
  key_warning?: string | null;
  [key: string]: unknown;
};

export type AiProviderTest = {
  ok: boolean;
  error?: string;
  latency_ms?: number;
  model?: string;
  [key: string]: unknown;
};

export type AiProviderCapabilities = {
  provider: string;
  ok: boolean;
  error?: string;
  capabilities?: Record<string, boolean>;
  note?: string;
  [key: string]: unknown;
};

export const AiProviderService = {
  get(): Promise<AiProviderPublic> {
    return api.get<AiProviderPublic>(PREFIX);
  },
  presets(): Promise<Record<string, { label: string; baseURL: string; model: string; note: string }>> {
    return api.get(`${PREFIX}/presets`);
  },
  update(input: Record<string, unknown>): Promise<AiProviderPublic> {
    return api.put<AiProviderPublic>(PREFIX, input);
  },
  test(): Promise<AiProviderTest> {
    return api.post<AiProviderTest>(`${PREFIX}/test`, {});
  },
  capabilities(): Promise<AiProviderCapabilities> {
    return api.get<AiProviderCapabilities>(`${PREFIX}/capabilities`);
  },
};
