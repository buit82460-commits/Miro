"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AppShell } from "@/components/miro-layout/AppShell";
import {
  TactileButton,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from "@/features/design-system/components/TactileCommonComponents";

const INPUT_CLS =
  "h-10 rounded-[12px] border-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-surface-clean)] px-3.5 text-[14px] text-[var(--ds-ink-primary)] placeholder:text-[#9E9585] focus:border-[var(--ds-bronze-base)] focus:outline-none";
const SELECT_CLS =
  "h-10 rounded-[12px] border-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-surface-clean)] px-2 text-[14px] text-[var(--ds-ink-primary)] focus:border-[var(--ds-bronze-base)] focus:outline-none";
const ERR_CLS = "font-bold text-[#8A1C1C]";
const CARD_CLS = "ds-tactile-card my-4 p-4";
import { MiroApiError } from "@/lib/api/http";
import { isCredentialRef } from "@/lib/services/connections.service";
import {
  accountCreateSchema,
  verifyEvidenceSchema,
  type AccountCreateInput,
  type VerifyEvidenceInput,
} from "@/lib/schemas/miro.schema";
import {
  useConnectionAccounts,
  useConnectionDefault,
  useCreateAccount,
  usePauseAccount,
  useReconnectAccount,
  useRevokeAccount,
  useSetDefaultAccount,
  useVerifyAccount,
} from "@/hooks/data/useConnections";

function errMsg(e: unknown): string {
  if (e instanceof MiroApiError) {
    switch (e.kind) {
      case "NETWORK":
        return e.message;
      case "NOT_FOUND":
        return `Không tìm thấy: ${e.message}`;
      case "BAD_REQUEST":
        return `BE từ chối: ${e.message}`;
      case "CONFLICT":
        return `Trùng/phiên cũ: ${e.message}`;
      case "VALIDATION":
        return `Dữ liệu chưa hợp lệ: ${e.message}`;
      case "UNAVAILABLE":
        return `Chưa sẵn sàng: ${e.message}`;
      default:
        return `Lỗi BE: ${e.message}`;
    }
  }
  return `Thất bại: ${(e as Error).message}`;
}

function statusBadge(status: string) {
  const tone: SemanticBadgeTone =
    status === "connected"
      ? "success"
      : status === "paused" || status === "pending"
        ? "warning"
        : status === "revoked"
          ? "error"
          : "neutral";
  return <TactileSemanticBadge tone={tone}>{status}</TactileSemanticBadge>;
}

export default function ConnectionsPage() {
  const [platformFilter, setPlatformFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [defaultPlatform, setDefaultPlatform] = useState("tiktok");
  const [msg, setMsg] = useState("");
  const [evidenceFor, setEvidenceFor] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useConnectionAccounts(platformFilter, statusFilter);
  const { data: defaultRes } = useConnectionDefault(defaultPlatform || undefined);
  const create = useCreateAccount();
  const verify = useVerifyAccount();
  const pause = usePauseAccount();
  const reconnect = useReconnectAccount();
  const revoke = useRevokeAccount();
  const setDefault = useSetDefaultAccount();

  const createForm = useForm<AccountCreateInput>({
    resolver: zodResolver(accountCreateSchema),
    defaultValues: {
      platform: "",
      account_id: "",
      display_name: "",
      credential_ref: "",
      profile_binding_id: "",
      browser_instance_id: "",
    },
  });

  const evidenceForm = useForm<VerifyEvidenceInput>({
    resolver: zodResolver(verifyEvidenceSchema),
    defaultValues: {
      tab_id: "",
      platform_id: "",
      profile_binding_id: "",
      observed_account_id: "",
      target_id: "",
      browser_instance_id: "",
      window_id: "",
      observed_account_id_after: "",
      profile_path: "",
      profile_path_after: "",
    },
  });

  const onCreate = (input: AccountCreateInput) => {
    setMsg("");
    create.mutate(input, {
      onSuccess: (a) => {
        setMsg(`Đã thêm ${a.id} (status=${a.status}). Verify bằng evidence tab thật để connected.`);
        createForm.reset();
      },
      onError: (e) => setMsg(errMsg(e)),
    });
  };

  const runVerify = (id: string, input: VerifyEvidenceInput, mode: "verify" | "reconnect") => {
    setMsg("");
    const done = {
      onSuccess: (a: { id: string; status: string }) => {
        setMsg(`${mode === "verify" ? "Đã verify" : "Đã kết nối lại"} ${a.id} → ${a.status}.`);
        setEvidenceFor(null);
      },
      onError: (e: unknown) => setMsg(errMsg(e)),
    };
    if (mode === "verify") verify.mutate({ id, evidence: input }, done);
    else reconnect.mutate({ id, evidence: input }, done);
  };

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[1100px] space-y-4 p-4 sm:p-6">
        <TactilePageHeader
          topic="system-management"
          moduleColor="sand"
          title="Kết nối"
          subtitle="Accounts CRUD thật qua BE — verify bằng evidence từ tab thật."
        />
      <h1 data-testid="connections-title" className="hidden">Cài đặt → Kết nối</h1>
      {isLoading ? <p>Đang tải danh sách tài khoản…</p> : null}
      {isError ? <p className={ERR_CLS}>Chưa nối được BE (kiểm tra BE :8770 / NEXT_PUBLIC_API_BASE).</p> : null}
      {msg ? <p data-testid="connections-msg">{msg}</p> : null}

      <section className="my-4 flex items-center gap-2">
        <label>
          Lọc platform{" "}
          <input className={INPUT_CLS + " w-[140px]"}
            data-testid="connections-filter-platform"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            placeholder="tiktok"
          />
        </label>
        <label>
          Lọc status{" "}
          <input className={INPUT_CLS + " w-[140px]"}
            data-testid="connections-filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder="connected"
          />
        </label>
        <TactileButton size="sm" data-testid="connections-refresh" onClick={() => refetch()}>
          Tải lại
        </TactileButton>
      </section>

      <section data-testid="connections-form-section" className={CARD_CLS}>
        <h2>Thêm tài khoản (credential = tham chiếu, không secret thật)</h2>
        <form
          data-testid="connections-form"
          onSubmit={createForm.handleSubmit(onCreate)}
          className="flex max-w-[720px] flex-col gap-2"
        >
          <label>
            Platform{" "}
            <input className={INPUT_CLS} data-testid="connections-platform" {...createForm.register("platform")} placeholder="tiktok" />
          </label>
          {createForm.formState.errors.platform ? (
            <p className={ERR_CLS}>{createForm.formState.errors.platform.message}</p>
          ) : null}
          <label>
            Account id{" "}
            <input className={INPUT_CLS} data-testid="connections-account-id" {...createForm.register("account_id")} placeholder="kemkhongta" />
          </label>
          {createForm.formState.errors.account_id ? (
            <p className={ERR_CLS}>{createForm.formState.errors.account_id.message}</p>
          ) : null}
          <label>
            Tên hiển thị{" "}
            <input className={INPUT_CLS} data-testid="connections-display-name" {...createForm.register("display_name")} placeholder="Kênh TikTok" />
          </label>
          <label>
            Credential ref{" "}
            <input className={INPUT_CLS + " min-w-[320px]"}
              data-testid="connections-credential-ref"
              {...createForm.register("credential_ref")}
              placeholder="vault:miro/tiktok/kemkhongta"
            />
          </label>
          {createForm.formState.errors.credential_ref ? (
            <p className={ERR_CLS}>{createForm.formState.errors.credential_ref.message}</p>
          ) : null}
          <div className="flex gap-2">
            <label>
              Profile binding{" "}
              <input className={INPUT_CLS} data-testid="connections-profile-binding" {...createForm.register("profile_binding_id")} placeholder="prof-1" />
            </label>
            <label>
              Browser instance{" "}
              <input className={INPUT_CLS} data-testid="connections-browser-instance" {...createForm.register("browser_instance_id")} placeholder="inst-1" />
            </label>
          </div>
          <TactileButton size="sm" variant="warm-bronze" data-testid="connections-submit" type="submit" disabled={create.isPending}>
            {create.isPending ? "Đang thêm…" : "Thêm tài khoản"}
          </TactileButton>
        </form>
      </section>

      <section className="my-4">
        <h2>Default theo platform</h2>
        <div className="flex items-center gap-2">
          <input className={INPUT_CLS + " w-[160px]"}
            data-testid="connections-default-platform"
            value={defaultPlatform}
            onChange={(e) => setDefaultPlatform(e.target.value)}
            placeholder="tiktok"
          />
          <span data-testid="connections-default-result">
            {defaultRes
              ? `${defaultRes.platform} → ${defaultRes.account ? JSON.stringify(defaultRes.account) : "chưa có"} (${defaultRes.source})`
              : "…"}
          </span>
        </div>
      </section>

      <section className="my-4">
        <h2>Danh sách ({(data ?? []).length})</h2>
        <ul data-testid="connections-list" className="list-none p-0">
          {(data ?? []).map((a) => (
            <li
              key={a.id}
              data-testid={`connection-${a.id}`}
              className="ds-tactile-card mb-2 p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <b>{a.id}</b>
                {statusBadge(a.status)}
                {a.is_default ? <span data-testid={`connection-default-${a.id}`}>· default</span> : null}
              </div>
              <p className="my-1 text-[var(--ds-ink-muted)]">
                credential_ref:{" "}
                <code data-testid={`connection-cred-${a.id}`}>
                  {a.credential_ref
                    ? isCredentialRef(a.credential_ref)
                      ? a.credential_ref
                      : "ref (đã ẩn giá trị)"
                    : "(đã thu hồi / chưa có)"}
                </code>
                {" · "}profile: {a.profile_binding_id || "—"}
                {" · "}verified: {a.verified_at ? new Date(a.verified_at * 1000).toISOString() : "chưa"}
                {a.evidence_sha ? ` · evidence ${a.evidence_sha.slice(0, 12)}…` : ""}
              </p>
              <div className="flex flex-wrap gap-2">
                <TactileButton size="sm"
                  data-testid={`connection-verify-${a.id}`}
                  onClick={() => {
                    setEvidenceFor(`verify:${a.id}`);
                    evidenceForm.reset({
                      tab_id: "",
                      platform_id: a.platform,
                      profile_binding_id: a.profile_binding_id ?? "",
                      observed_account_id: a.account_id,
                      target_id: "",
                      browser_instance_id: a.browser_instance_id ?? "",
                      window_id: "",
                      observed_account_id_after: "",
                      profile_path: "",
                      profile_path_after: "",
                    });
                  }}
                >
                  Verify (tab thật)
                </TactileButton>
                <TactileButton size="sm"
                  data-testid={`connection-reconnect-${a.id}`}
                  onClick={() => {
                    setEvidenceFor(`reconnect:${a.id}`);
                    evidenceForm.reset({
                      tab_id: "",
                      platform_id: a.platform,
                      profile_binding_id: a.profile_binding_id ?? "",
                      observed_account_id: a.account_id,
                      target_id: "",
                      browser_instance_id: a.browser_instance_id ?? "",
                      window_id: "",
                      observed_account_id_after: "",
                      profile_path: "",
                      profile_path_after: "",
                    });
                  }}
                >
                  Kết nối lại
                </TactileButton>
                <TactileButton size="sm"
                  data-testid={`connection-pause-${a.id}`}
                  onClick={() =>
                    pause.mutate(a.id, {
                      onSuccess: (r) => setMsg(`Đã tạm dừng ${r.id} → ${r.status}.`),
                      onError: (e) => setMsg(errMsg(e)),
                    })
                  }
                >
                  Tạm dừng
                </TactileButton>
                <TactileButton size="sm"
                  data-testid={`connection-set-default-${a.id}`}
                  onClick={() =>
                    setDefault.mutate(a.id, {
                      onSuccess: (r) => setMsg(`Đã đặt ${r.id} làm default ${r.platform}.`),
                      onError: (e) => setMsg(errMsg(e)),
                    })
                  }
                >
                  Đặt default
                </TactileButton>
                <TactileButton size="sm"
                  variant="destructive" data-testid={`connection-revoke-${a.id}`}
                  onClick={() => {
                    if (!window.confirm(`Thu hồi ${a.id}? Credential ref sẽ bị xóa.`)) return;
                    revoke.mutate(a.id, {
                      onSuccess: (r) => setMsg(`Đã thu hồi ${r.id} → ${r.status}.`),
                      onError: (e) => setMsg(errMsg(e)),
                    });
                  }}
                >
                  Thu hồi
                </TactileButton>
              </div>
              {evidenceFor === `verify:${a.id}` || evidenceFor === `reconnect:${a.id}` ? (
                <form
                  data-testid={`connection-evidence-${a.id}`}
                  onSubmit={evidenceForm.handleSubmit((v) =>
                    runVerify(a.id, v, evidenceFor.startsWith("verify") ? "verify" : "reconnect"),
                  )}
                  className="mt-2 flex max-w-[640px] flex-col gap-1.5 rounded-[var(--ds-radius-md)] border-[1.5px] border-[var(--ds-border-hairline)] bg-[var(--ds-surface-cream)] p-2"
                >
                  <b>VerifyEvidence từ tab thật đang mở ({a.platform})</b>
                  <label>
                    tab_id <input className={INPUT_CLS} data-testid={`evidence-tab-${a.id}`} {...evidenceForm.register("tab_id")} />
                  </label>
                  <label>
                    observed_account_id (đọc từ tab){" "}
                    <input className={INPUT_CLS} data-testid={`evidence-observed-${a.id}`} {...evidenceForm.register("observed_account_id")} />
                  </label>
                  <label>
                    target_id <input className={INPUT_CLS} {...evidenceForm.register("target_id")} />
                  </label>
                  {evidenceForm.formState.errors.tab_id || evidenceForm.formState.errors.observed_account_id ? (
                    <p className={ERR_CLS}>Nhập tab_id + observed_account_id khớp account.</p>
                  ) : null}
                  <div className="flex gap-2">
                    <TactileButton size="sm"
                      data-testid={`evidence-submit-${a.id}`}
                      type="submit"
                      disabled={verify.isPending || reconnect.isPending}
                    >
                      {evidenceFor.startsWith("verify") ? "Gửi verify" : "Gửi kết nối lại"}
                    </TactileButton>
                    <TactileButton size="sm" type="button" onClick={() => setEvidenceFor(null)}>
                      Hủy
                    </TactileButton>
                  </div>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
          </div>
    </AppShell>
  );
}
