"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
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
import {
  useClonePlatform,
  usePatchCapability,
  usePlatforms,
  usePlatformsHistory,
  useRollbackRegistry,
  useUpsertPlatform,
} from "@/hooks/data/useMiro";
import {
  platformCloneSchema,
  platformUpsertSchema,
  rollbackSchema,
  type PlatformUpsertInput,
} from "@/lib/schemas/miro.schema";

const CAPS = ["list", "download", "draft", "publish", "reconcile", "watch"] as const;
const READ_CAPS = ["list", "download", "reconcile", "watch"];
const PUB_CAPS = ["draft", "publish"];

function badge(s: string) {
  const tone: SemanticBadgeTone =
    s === "SUPPORTED" || s === "READY"
      ? "success"
      : s === "PARTIAL" || s === "DEGRADED"
        ? "warning"
        : s === "BLOCKED"
          ? "blocked"
          : s === "UNSUPPORTED" || s === "UNAVAILABLE"
            ? "neutral"
            : "unknown";
  return <TactileSemanticBadge tone={tone}>{s}</TactileSemanticBadge>;
}

const CAP_KEY_OPTIONS = ["list", "download", "draft", "publish", "reconcile", "watch"] as const;
const CAP_STATUS_OPTIONS = ["SUPPORTED", "PARTIAL", "BLOCKED", "UNKNOWN"] as const;

export default function PlatformsPage() {
  const { data, isLoading, isError } = usePlatforms();
  const { data: historyData } = usePlatformsHistory();
  const upsert = useUpsertPlatform();
  const clone = useClonePlatform();
  const rollback = useRollbackRegistry();
  const patchCap = usePatchCapability();
  const [msg, setMsg] = useState("");
  const [cloneId, setCloneId] = useState("");
  const [patchPlatform, setPatchPlatform] = useState("");
  const [patchCapName, setPatchCapName] = useState("publish");
  const [patchStatus, setPatchStatus] = useState("");
  const [patchEvidence, setPatchEvidence] = useState("");

  const form = useForm<PlatformUpsertInput>({
    resolver: zodResolver(platformUpsertSchema),
    defaultValues: {
      id: "",
      name: "",
      runtime: "",
      accounts: [],
      track_read: "UNKNOWN",
      track_publish: "UNKNOWN",
      capabilities: [],
    },
  });
  const capsField = useFieldArray<PlatformUpsertInput, "capabilities", "id">({
    control: form.control,
    name: "capabilities",
  });
  const [accountDraft, setAccountDraft] = useState("");
  const accountList = form.watch("accounts") ?? [];

  const rollbackForm = useForm<{ version: number }>({
    resolver: zodResolver(rollbackSchema),
    defaultValues: { version: 1 },
  });

  const onUpsert = (input: PlatformUpsertInput) => {
    setMsg("");
    upsert.mutate(input, {
      onSuccess: (r) => {
        setMsg(`Đã đăng ký/cập nhật ${input.id} — registry v${r.version}.`);
        form.reset({
          id: "",
          name: "",
          runtime: "",
          accounts: [],
          track_read: "UNKNOWN",
          track_publish: "UNKNOWN",
          capabilities: [],
        });
      },
      onError: (e) => setMsg(`Lưu thất bại: ${(e as Error).message}`),
    });
  };

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[1100px] space-y-4 p-4 sm:p-6">
        <TactilePageHeader
          topic="system-management"
          moduleColor="sand"
          title="Nền tảng"
          subtitle="Registry versioned từ BE — update + rollback giữ task cũ."
        />
      <h1 data-testid="platforms-title" className="hidden">Cài đặt → Nền tảng</h1>
      <p>Registry version <b data-testid="registry-version">{(data as any)?.version ?? "…"}</b> · đọc
        (list/download/reconcile/watch) và đăng (draft/publish) tách riêng · update + rollback giữ
        task cũ (task pin version).
        {historyData ? (
          <span data-testid="registry-history">
            {" "}· history: {(historyData.history ?? []).map((h) => `v${h.version}`).join(", ") || "trống"}
          </span>
        ) : null}
      </p>
      {isLoading ? <p>Đang tải registry nền tảng…</p> : null}
      {isError ? <p className={ERR_CLS}>Chưa nối được BE.</p> : null}
      {msg ? <p data-testid="platforms-msg">{msg}</p> : null}

      <section data-testid="platform-form-section" className={CARD_CLS}>
        <h2>Thêm / cập nhật platform (form phức tạp)</h2>
        <form
          data-testid="platform-form"
          onSubmit={form.handleSubmit(onUpsert)}
          className="flex max-w-[720px] flex-col gap-2"
        >
          <label>
            id (vd: zalo){" "}
            <input className={INPUT_CLS} data-testid="platform-id" {...form.register("id")} placeholder="threads" />
          </label>
          {form.formState.errors.id ? (
            <p className={ERR_CLS}>{form.formState.errors.id.message}</p>
          ) : null}
          <label>
            Tên hiển thị{" "}
            <input className={INPUT_CLS} data-testid="platform-name" {...form.register("name")} placeholder="Threads" />
          </label>
          {form.formState.errors.name ? (
            <p className={ERR_CLS}>{form.formState.errors.name.message}</p>
          ) : null}
          <label>
            Runtime (adapter… ){" "}
            <input className={INPUT_CLS + " min-w-[320px]"}
              data-testid="platform-runtime"
              {...form.register("runtime")}
              placeholder="adapter threads v1"
            />
          </label>
          {form.formState.errors.runtime ? (
            <p className={ERR_CLS}>{form.formState.errors.runtime.message}</p>
          ) : null}

          <div>
            <b>Tài khoản ({accountList.length}/20)</b>
            <div className="mt-1 flex gap-2">
              <input className={INPUT_CLS}
                data-testid="platform-account-draft"
                value={accountDraft}
                onChange={(e) => setAccountDraft(e.target.value)}
                placeholder="@miro.demo"
              />
              <TactileButton size="sm"
                type="button"
                data-testid="platform-account-add"
                onClick={() => {
                  if (!accountDraft.trim()) return;
                  form.setValue("accounts", [...accountList, accountDraft.trim()], {
                    shouldValidate: true,
                  });
                  setAccountDraft("");
                }}
              >
                Thêm tài khoản
              </TactileButton>
            </div>
            <ul data-testid="platform-accounts">
              {accountList.map((a, i) => (
                <li key={`${a}-${i}`} data-testid={`platform-account-${i}`}>
                  <input className={INPUT_CLS} {...form.register(`accounts.${i}` as const)} />
                  <TactileButton size="sm"
                    type="button"
                    onClick={() =>
                      form.setValue(
                        "accounts",
                        accountList.filter((_, j) => j !== i),
                        { shouldValidate: true },
                      )
                    }
                  >
                    Xóa
                  </TactileButton>
                </li>
              ))}
            </ul>
            {form.formState.errors.accounts ? (
              <p className={ERR_CLS}>Danh sách tài khoản chưa hợp lệ</p>
            ) : null}
          </div>

          <div className="flex gap-2">
            <label>
              Track đọc{" "}
              <select className={SELECT_CLS} data-testid="platform-track-read" {...form.register("track_read")}>
                <option value="READY">READY</option>
                <option value="DEGRADED">DEGRADED</option>
                <option value="UNKNOWN">UNKNOWN</option>
              </select>
            </label>
            <label>
              Track đăng{" "}
              <select className={SELECT_CLS} data-testid="platform-track-publish" {...form.register("track_publish")}>
                <option value="READY">READY</option>
                <option value="DEGRADED">DEGRADED</option>
                <option value="BLOCKED">BLOCKED</option>
                <option value="UNKNOWN">UNKNOWN</option>
              </select>
            </label>
          </div>

          <div>
            <b>Capabilities ({capsField.fields.length}/6)</b>{" "}
            <TactileButton size="sm"
              type="button"
              data-testid="platform-cap-add"
              onClick={() =>
                capsField.append({
                  key: "list",
                  status: "SUPPORTED",
                  runtime: "",
                  input: "",
                  output: "",
                  evidence: "",
                })
              }
            >
              Thêm capability
            </TactileButton>
            {capsField.fields.map((f, i) => (
              <div
                key={f.id}
                data-testid={`platform-cap-${i}`}
                className="mt-2 rounded-[var(--ds-radius-md)] border-[1.5px] border-[var(--ds-border-hairline)] bg-[var(--ds-surface-cream)] p-2"
              >
                <select className={SELECT_CLS} {...form.register(`capabilities.${i}.key` as const)}>
                  {CAP_KEY_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>{" "}
                <select className={SELECT_CLS} {...form.register(`capabilities.${i}.status` as const)}>
                  {CAP_STATUS_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>{" "}
                <TactileButton size="sm" type="button" onClick={() => capsField.remove(i)}>
                  Xóa
                </TactileButton>
                <br />
                <input className={INPUT_CLS}
                  {...form.register(`capabilities.${i}.runtime` as const)}
                  placeholder="runtime"
                />{" "}
                <input className={INPUT_CLS} {...form.register(`capabilities.${i}.input` as const)} placeholder="input" />{" "}
                <input className={INPUT_CLS}
                  {...form.register(`capabilities.${i}.output` as const)}
                  placeholder="output"
                />{" "}
                <input className={INPUT_CLS}
                  {...form.register(`capabilities.${i}.evidence` as const)}
                  placeholder="evidence"
                />
              </div>
            ))}
          </div>

          <TactileButton size="sm" variant="warm-bronze" data-testid="platform-submit" type="submit" disabled={upsert.isPending}>
            {upsert.isPending ? "Đang lưu…" : "Đăng ký mới / Cập nhật"}
          </TactileButton>
        </form>

        <form
          data-testid="clone-form"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = platformCloneSchema.safeParse({ new_id: cloneId });
            if (!parsed.success) {
              setMsg(parsed.error.issues[0]?.message ?? "new_id chưa hợp lệ");
              return;
            }
            const first = data?.platforms?.[0];
            if (!first) {
              setMsg("Chưa có platform để nhân bản");
              return;
            }
            clone.mutate(
              { id: String(first.id), new_id: parsed.data.new_id },
              {
                onSuccess: (r) => setMsg(`Đã nhân bản — registry v${r.version}.`),
                onError: (e2) => setMsg(`Nhân bản thất bại: ${(e2 as Error).message}`),
              },
            );
          }}
          className="mt-3 flex items-center gap-2"
        >
          <input className={INPUT_CLS}
            data-testid="clone-new-id"
            placeholder="new_id nhân bản (để trống = auto)"
            value={cloneId}
            onChange={(e) => setCloneId(e.target.value)}
          />
          <TactileButton size="sm" variant="warm-bronze" data-testid="clone-submit" type="submit">
            Nhân bản platform đầu tiên
          </TactileButton>
        </form>

        <form
          data-testid="rollback-form"
          onSubmit={rollbackForm.handleSubmit((v) =>
            rollback.mutate(v, {
              onSuccess: (r) => setMsg(`Đã rollback registry về v${r.version} (giữ task cũ).`),
              onError: (e) => setMsg(`Rollback thất bại: ${(e as Error).message}`),
            }),
          )}
          className="mt-3 flex items-center gap-2"
        >
          <input className={INPUT_CLS + " w-[200px]"}
            data-testid="rollback-version"
            type="number"
            {...rollbackForm.register("version")}
          />
          <TactileButton size="sm" variant="warm-bronze" data-testid="rollback-submit" type="submit">
            Rollback (giữ task cũ)
          </TactileButton>
        </form>
        {rollbackForm.formState.errors.version ? (
          <p className={ERR_CLS}>{rollbackForm.formState.errors.version.message}</p>
        ) : null}

        <form
          data-testid="capability-patch-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!patchPlatform.trim() || !patchCapName) {
              setMsg("Nhập platform id + capability để PATCH");
              return;
            }
            const patch: Record<string, string> = {};
            if (patchStatus.trim()) patch.status = patchStatus.trim();
            if (patchEvidence.trim()) patch.evidence = patchEvidence.trim();
            if (Object.keys(patch).length === 0) {
              setMsg("Nhập ít nhất 1 field (status/evidence)");
              return;
            }
            patchCap.mutate(
              { platformId: patchPlatform.trim(), capability: patchCapName, patch },
              {
                onSuccess: (r) => setMsg(`Đã PATCH ${patchCapName} @ ${patchPlatform} — registry v${r.version}.`),
                onError: (err) => setMsg(`PATCH thất bại: ${(err as Error).message}`),
              },
            );
          }}
          className="ds-tactile-card mt-4 p-3"
        >
          <b>PATCH capability (all-optional)</b>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input className={INPUT_CLS}
              data-testid="cap-patch-platform"
              placeholder="platform id (vd: shopee)"
              value={patchPlatform}
              onChange={(e) => setPatchPlatform(e.target.value)}
            />
            <select className={SELECT_CLS}
              data-testid="cap-patch-name"
              value={patchCapName}
              onChange={(e) => setPatchCapName(e.target.value)}
            >
              {CAP_KEY_OPTIONS.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
            <select className={SELECT_CLS}
              data-testid="cap-patch-status"
              value={patchStatus}
              onChange={(e) => setPatchStatus(e.target.value)}
            >
              <option value="">(giữ status)</option>
              {CAP_STATUS_OPTIONS.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
            <input className={INPUT_CLS + " min-w-[220px]"}
              data-testid="cap-patch-evidence"
              placeholder="evidence"
              value={patchEvidence}
              onChange={(e) => setPatchEvidence(e.target.value)}
            />
            <TactileButton size="sm" variant="warm-bronze" data-testid="cap-patch-submit" type="submit" disabled={patchCap.isPending}>
              {patchCap.isPending ? "Đang PATCH…" : "PATCH capability"}
            </TactileButton>
          </div>
        </form>
      </section>

      {(data?.platforms ?? []).map((p) => (
        <section
          key={String(p.id)}
          data-testid={`platform-${String(p.id)}`}
          className={CARD_CLS}
        >
          <h2>
            {String(p.name)} <small>({String(p.id)} · v{String(p.version)})</small>
          </h2>
          <p className="flex gap-4">
            <span>Đọc: {badge(String(p.tracks.read))}</span>
            <span>Đăng: {badge(String(p.tracks.publish))}</span>
          </p>
          <p className="text-[var(--ds-ink-muted)]">{String(p.runtime)}</p>
          <p>Tài khoản: {(p.accounts ?? []).join(" · ") || "—"}</p>

          <h3>Đọc (read-only)</h3>
          <table cellPadding={6} className="w-full border-collapse text-[13px]">
            <thead>
              <tr>
                <th className="border-b-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)] px-2 py-1.5 text-left font-extrabold text-[var(--ds-ink-primary)]">Capability</th>
                <th className="border-b-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)] px-2 py-1.5 text-left font-extrabold text-[var(--ds-ink-primary)]">Trạng thái</th>
                <th className="border-b-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)] px-2 py-1.5 text-left font-extrabold text-[var(--ds-ink-primary)]">Runtime</th>
                <th className="border-b-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)] px-2 py-1.5 text-left font-extrabold text-[var(--ds-ink-primary)]">In/Out</th>
                <th className="border-b-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)] px-2 py-1.5 text-left font-extrabold text-[var(--ds-ink-primary)]">Bằng chứng</th>
              </tr>
            </thead>
            <tbody>
              {READ_CAPS.map((c) => (
                <tr key={c} className="border-t border-[var(--ds-border-hairline)]">
                  <td>
                    <b>{c}</b>
                  </td>
                  <td>{badge(String(p.capabilities[c]?.status ?? "?"))}</td>
                  <td>{String(p.capabilities[c]?.runtime ?? "")}</td>
                  <td>
                    {String(p.capabilities[c]?.input ?? "")} →{" "}
                    {String(p.capabilities[c]?.output ?? "")}
                  </td>
                  <td>
                    <small>{String(p.capabilities[c]?.evidence ?? "")}</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3>Đăng (side-effect)</h3>
          <table cellPadding={6} className="w-full border-collapse text-[13px]">
            <thead>
              <tr>
                <th className="border-b-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)] px-2 py-1.5 text-left font-extrabold text-[var(--ds-ink-primary)]">Capability</th>
                <th className="border-b-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)] px-2 py-1.5 text-left font-extrabold text-[var(--ds-ink-primary)]">Trạng thái</th>
                <th className="border-b-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)] px-2 py-1.5 text-left font-extrabold text-[var(--ds-ink-primary)]">Runtime</th>
                <th className="border-b-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)] px-2 py-1.5 text-left font-extrabold text-[var(--ds-ink-primary)]">In/Out</th>
                <th className="border-b-[1.5px] border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)] px-2 py-1.5 text-left font-extrabold text-[var(--ds-ink-primary)]">Bằng chứng</th>
              </tr>
            </thead>
            <tbody>
              {PUB_CAPS.map((c) => (
                <tr key={c} className="border-t border-[var(--ds-border-hairline)]">
                  <td>
                    <b>{c}</b>
                  </td>
                  <td>{badge(String(p.capabilities[c]?.status ?? "?"))}</td>
                  <td>{String(p.capabilities[c]?.runtime ?? "")}</td>
                  <td>
                    {String(p.capabilities[c]?.input ?? "")} →{" "}
                    {String(p.capabilities[c]?.output ?? "")}
                  </td>
                  <td>
                    <small>{String(p.capabilities[c]?.evidence ?? "")}</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}

      <p className="text-[var(--ds-ink-muted)]">
        Chi tiết ma trận đầy đủ: <code>docs/platform-matrix.md</code> · capabilities còn lại:{" "}
        {CAPS.join(", ")}
      </p>
          </div>
    </AppShell>
  );
}
