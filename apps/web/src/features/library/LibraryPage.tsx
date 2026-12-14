"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { Archive, Link2, Loader2, ShieldAlert } from 'lucide-react';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import { BeReadinessNote } from '@/features/design-system/components/BeReadinessNote';
import { useLibraryAssets, useLibraryCollections, useLibraryTrace, useStudioMediaProbe, useStudioProjectProbe } from '@/hooks/data/useMiro';
import type { LibraryAsset as BeLibraryAsset } from '@/lib/services/library.service';
import {
  TactileButton,
  TactileInput,
  TactileMetaChip,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';

export function LibraryPage({
  initialCollectionId,
  initialAssetId,
}: {
  initialCollectionId?: string;
  initialAssetId?: string;
}) {
  const navigate = useNavigate();
  const scenario = useMiroScenario();
  const {
    setArtifactViewerOpen,
    relinkMissingAsset,
    archivedAssetIds,
    archiveAsset,
  } = scenario;
  // BE library that (routers/library.py qua /api/library/**). BE loi/down ->
  // fallback scenario + thong bao ro o duoi, khong gia vo BE that.
  const beAssetsQuery = useLibraryAssets();
  const beCollectionsQuery = useLibraryCollections();
  const usingBeLibrary = beAssetsQuery.isSuccess;
  const beAssets: BeLibraryAsset[] = beAssetsQuery.data?.assets ?? [];
  const beCollections = beCollectionsQuery.data?.collections ?? [];
  const assets: typeof scenario.assets = usingBeLibrary
    ? beAssets.map((a) => ({
        id: a.id,
        projectId: '',
        collectionId: (a.collections as string[] | undefined)?.[0] ?? '',
        title: a.name ?? a.file_name ?? a.id,
        filename: a.file_name ?? a.name ?? '',
        kind: ((a.kind as string) === 'audio' || a.kind === 'document' || a.kind === 'image' || a.kind === 'render_artifact' ? a.kind : 'video') as typeof scenario.assets[number]['kind'],
        sizeLabel: a.size != null ? `${a.size} B` : '',
        sha256: a.sha256 ?? '',
        status: (a.missing ? 'missing_file' : 'verified') as typeof scenario.assets[number]['status'],
        tags: a.tags ?? [],
        createdAt: '',
        previewSummary: a.missing ? 'BE danh dau missing file.' : 'Asset BE that (GET /library/assets).',
      }))
    : scenario.assets;
  const collections = usingBeLibrary
    ? beCollections.map((c) => ({
        id: c.id,
        projectId: '',
        title: c.name ?? c.id,
        description: '',
        assetCount: c.asset_ids?.length ?? 0,
        updatedAt: '',
      }))
    : scenario.collections;

  const [query, setQuery] = useState('');
  const [activeCollection, setActiveCollection] = useState<string>(initialCollectionId ?? 'all');
  const [selectedId, setSelectedId] = useState<string>(
    initialAssetId && assets.some((a) => a.id === initialAssetId)
      ? initialAssetId
      : assets[0]?.id ?? '',
  );
  const [notice, setNotice] = useState('');
  const isLoading = beAssetsQuery.isPending;
  const loadError = beAssetsQuery.isError
    ? 'BE library chưa khả dụng (GET /library/assets lỗi/down) — đang hiển thị scenario fallback, không phải dữ liệu BE thật.'
    : null;
  // FE-INT-D: render_id BE thật do user nhập (GET /threads/history cần cả
  // publication_id + render_id hợp lệ). Hook đặt sau `current` để phone đúng thứ tự.
  const [traceRenderId, setTraceRenderId] = useState('');

  // Resync when route params change (client-side nav reuses the page component).
  useEffect(() => {
    if (initialCollectionId) {
      setActiveCollection(initialCollectionId);
    }
  }, [initialCollectionId]);
  useEffect(() => {
    if (initialAssetId) {
      const exists = assets.some((a) => a.id === initialAssetId && !archivedAssetIds.includes(a.id));
      if (exists && selectedId !== initialAssetId) {
        setSelectedId(initialAssetId);
      }
    }
  }, [initialAssetId, assets, archivedAssetIds, selectedId]);

  const visibleAssets = useMemo(
    () => assets.filter((a) => !archivedAssetIds.includes(a.id)),
    [assets, archivedAssetIds],
  );

  const filtered = useMemo(
    () =>
      visibleAssets.filter((a) => {
        if (activeCollection !== 'all' && a.collectionId !== activeCollection) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          if (!(a.title + a.filename + a.tags.join(' ')).toLowerCase().includes(q)) return false;
        }
        return true;
      }),
    [visibleAssets, activeCollection, query],
  );
  const current = visibleAssets.find((a) => a.id === selectedId) ?? filtered[0];

  // FE-INT-D: trace asset<->render<->post thật qua BE threads store.
  // GET /threads/history cần publication_id + render_id HỢP LỆ từ BE.
  // Scenario chỉ có linkedPublicationId, chưa có render_id thật → giữ idle +
  // hướng dẫn, KHÔNG gọi BE bằng id bịa. Mutations (archive/relink/delete)
  // giữ guard FE-local: BE chưa có endpoint relink/delete asset (F_MISSING).
  const tracePublicationId = current?.linkedPublicationId ?? '';
  const libraryTrace = useLibraryTrace(
    tracePublicationId || undefined,
    traceRenderId || undefined,
  );
  // FE-INT-D: resolvers read-only GO — probe studio project/media khi asset
  // có linkedStudioProjectId (video_id thật từ BE, không assume scenario id).
  const studioProbe = useStudioProjectProbe(current?.linkedStudioProjectId);
  const studioMedia = useStudioMediaProbe(
    current?.kind === 'video' || current?.kind === 'render_artifact'
      ? current?.linkedStudioProjectId
      : undefined,
  );
  const traceState: 'idle' | 'loading' | 'ok' | 'unavailable' =
    !tracePublicationId || !traceRenderId
      ? 'idle'
      : libraryTrace.isPending
        ? 'loading'
        : libraryTrace.isSuccess
          ? 'ok'
          : 'unavailable';

  const toneOf = (s: string): SemanticBadgeTone =>
    s === 'verified' ? 'success' : s === 'partial' ? 'warning' : s === 'missing_file' ? 'error' : 'neutral';

  const handleDelete = () => {
    if (!current) return;
    // FE-INT-D: mutations chưa activate — BE không có endpoint relink/delete
    // asset (F_MISSING). Giữ guard FE-local + nhãn rõ, không tự tạo CRUD giả.
    if (current.deleteGuardReason) {
      setNotice(`Delete Guard: không thể xóa vật lý. ${current.deleteGuardReason} Chỉ cho phép Archive hoặc gỡ liên kết. (BE chưa có endpoint delete — guard FE-local)`);
      return;
    }
    archiveAsset(current.id);
    const next = filtered.find((a) => a.id !== current.id);
    if (next) setSelectedId(next.id);
    setNotice(`Đã archive asset ${current.id} (demo-local, reload giữ nguyên nhờ persist). Xóa vật lý bị chặn theo Resource Lifecycle Guard.`);
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader
          topic="resource-library"
          moduleColor="sand"
          title="Thư viện tài nguyên."
          subtitle="Registry SHA-256 + Delete Guard — asset đang được tham chiếu không thể xóa vật lý, chỉ Archive hoặc gỡ liên kết."
          pills={[
            { id: 'assets', label: `${visibleAssets.length} assets` },
            { id: 'cols', label: `${collections.length} collections` },
          ]}
          action={
            <TactileInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên, file, tag…"
              className="w-56"
            />
          }
        />
        <ProjectContextBar />
        <FourDimStateBar />
        <BeReadinessNote page="library" />

        {isLoading && (
          <div className="flex items-center gap-2 rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] px-4 py-3 text-[12.5px] font-bold text-[var(--ds-ink-secondary)]">
            <Loader2 className="size-4 animate-spin" /> Đang tải thư viện assets…
          </div>
        )}
        {loadError && (
          <div className="rounded-[14px] bg-[var(--sem-error-bg)] border border-[var(--sem-error-border)] px-4 py-3 text-[12.5px] font-bold text-[var(--sem-error-fg)]">
            Lỗi tải Thư viện: {loadError}
          </div>
        )}

        {notice && (
          <div className="rounded-[14px] bg-[var(--sem-approval-bg)] border-[1.5px] border-[var(--sem-approval-border)] px-4 py-3 text-[12.5px] font-bold text-[var(--sem-approval-fg)]">
            {notice}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <TactileButton
            variant={activeCollection === 'all' ? 'primary-ink' : 'tactile-pill'}
            size="xs"
            onClick={() => setActiveCollection('all')}
          >
            Tất cả
          </TactileButton>
          {collections.map((c) => (
            <TactileButton
              key={c.id}
              variant={activeCollection === c.id ? 'primary-ink' : 'tactile-pill'}
              size="xs"
              onClick={() => setActiveCollection(c.id)}
            >
              {c.title} ({c.assetCount})
            </TactileButton>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filtered.length === 0 && (
              <p className="text-[13px] font-semibold text-[var(--ds-ink-secondary)]">Không có asset nào khớp bộ lọc.</p>
            )}
            {filtered.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setSelectedId(a.id);
                  setNotice('');
                }}
                className={`text-left rounded-[16px] border-[1.5px] p-4 cursor-pointer transition-all ${
                  current?.id === a.id
                    ? 'bg-[var(--ds-surface-clean)] border-[var(--ds-bronze-base)] shadow-[0_3px_0_var(--ds-bronze-base)]'
                    : 'bg-[var(--ds-surface-cream)] border-[var(--ds-border-hairline)] hover:border-[var(--ds-bronze-base)]'
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <TactileSemanticBadge tone={toneOf(a.status)}>{a.status}</TactileSemanticBadge>
                  <span className="font-mono text-[10.5px] text-[var(--ds-ink-muted)]">{a.kind}</span>
                </span>
                <span className="block mt-2 text-[13.5px] font-extrabold text-[var(--ds-ink-primary)] leading-snug">{a.title}</span>
                <span className="block mt-1 font-mono text-[11px] text-[var(--ds-ink-muted)] break-all">{a.sha256}</span>
                <span className="block mt-1 text-[11.5px] font-semibold text-[var(--ds-ink-secondary)]">
                  {a.sizeLabel}{a.duration ? ` · ${a.duration}` : ''}{a.resolution ? ` · ${a.resolution}` : ''}
                </span>
              </button>
            ))}
          </div>

          <div className="rounded-[18px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] p-5 space-y-3 h-fit lg:sticky lg:top-0">
            {!current ? (
              <p className="text-[13px] font-semibold text-[var(--ds-ink-secondary)]">Chọn một asset để xem chi tiết.</p>
            ) : (
              <>
                <h2 className="text-[16px] font-extrabold text-[var(--ds-ink-primary)] leading-snug" style={{ fontFamily: 'var(--ds-font-display)' }}>
                  {current.title}
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {current.tags.map((t) => (
                    <TactileMetaChip key={t} value={t} />
                  ))}
                </div>
                <p className="text-[12.5px] font-medium text-[var(--ds-ink-secondary)]">{current.previewSummary}</p>
                <p className="font-mono text-[11px] text-[var(--ds-ink-muted)] break-all">{current.sha256}</p>
                {/* FE-INT-D: BE trace thật — asset↔render↔post (không suy đoán) */}
                <div className="rounded-[12px] bg-[var(--ds-surface-cream)] border border-[var(--ds-border-hairline)] px-3 py-2.5 space-y-1.5">
                  <p className="text-[11.5px] font-extrabold text-[var(--ds-ink-primary)]">
                    Trace BE thật (asset↔render↔post)
                  </p>
                  {traceState === 'idle' && (
                    <p className="text-[11.5px] font-medium text-[var(--ds-ink-secondary)]">
                      {tracePublicationId
                        ? `publication ${tracePublicationId} chưa có render_id BE thật — nhập render_id để truy trace, hoặc mở Studio Project.`
                        : 'Asset chưa gắn publication BE — trace chỉ khả dụng cho render_artifact đã xuất bản.'}
                    </p>
                  )}
                  {tracePublicationId && (
                    <div className="flex flex-col sm:flex-row gap-1.5">
                      <TactileInput
                        value={traceRenderId}
                        onChange={(e) => setTraceRenderId(e.target.value.trim())}
                        placeholder="render_id BE thật…"
                        className="font-mono"
                      />
                    </div>
                  )}
                  {traceState === 'loading' && (
                    <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-[var(--ds-ink-secondary)]">
                      <Loader2 className="size-3.5 animate-spin" /> Đang truy trace BE…
                    </p>
                  )}
                  {traceState === 'ok' && (
                    <pre className="max-h-40 overflow-auto rounded-[8px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-hairline)] p-2 font-mono text-[10.5px] text-[var(--ds-ink-primary)] whitespace-pre-wrap break-all">
                      {JSON.stringify(libraryTrace.data, null, 2)}
                    </pre>
                  )}
                  {traceState === 'unavailable' && (
                    <p className="text-[11.5px] font-bold text-[var(--sem-error-fg)]">
                      BE không có trace cho cặp id này (404/500 trung thực) — không suy đoán posted.
                    </p>
                  )}
                  {(studioProbe.isSuccess || studioMedia.isSuccess) && (
                    <p className="text-[11.5px] font-bold text-[var(--ds-ink-secondary)]">
                      Studio probe: project {studioProbe.isSuccess ? 'có thật trên BE' : 'chưa có'} ·
                      media {studioMedia.isSuccess ? 'có thật trên BE' : 'chưa có'}.
                    </p>
                  )}
                  {(studioProbe.isError || studioMedia.isError) && (
                    <p className="text-[11.5px] font-medium text-[var(--ds-ink-secondary)]">
                      Studio probe BE: chưa có project/media thật cho id này (404 trung thực).
                    </p>
                  )}
                </div>
                {current.deleteGuardReason && (
                  <p className="rounded-[12px] bg-[var(--sem-approval-bg)] border border-[var(--sem-approval-border)] px-3 py-2 text-[12px] font-bold text-[var(--sem-approval-fg)] flex gap-1.5">
                    <ShieldAlert className="size-4 shrink-0" /> {current.deleteGuardReason}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <TactileButton variant="warm-bronze" size="sm" onClick={() => setArtifactViewerOpen(true, current.id)}>
                    Xem Artifact
                  </TactileButton>
                  {current.linkedAnalysisId && (
                    <TactileButton
                      variant="tactile-pill"
                      size="sm"
                      onClick={() => navigate(`/media-intelligence/analyses/${current.linkedAnalysisId}`)}
                    >
                      Mở phân tích
                    </TactileButton>
                  )}
                  {current.linkedStudioProjectId && (
                    <TactileButton
                      variant="tactile-pill"
                      size="sm"
                      onClick={() => navigate(`/studio/projects/${current.linkedStudioProjectId}`)}
                    >
                      Mở Studio Project
                    </TactileButton>
                  )}
                  {current.status === 'missing_file' && (
                    <TactileButton
                      variant="tactile-pill"
                      size="sm"
                      icon={<Link2 className="size-4" />}
                      onClick={() => {
                        relinkMissingAsset(current.id);
                        setNotice(`Đã relink asset ${current.id} về bản SHA-256 khớp registry. (demo-local, reload giữ nguyên nhờ persist)`);
                      }}
                    >
                      Relink
                    </TactileButton>
                  )}
                  <TactileButton variant="destructive" size="sm" icon={<Archive className="size-4" />} onClick={handleDelete}>
                    Xóa (Guard)
                  </TactileButton>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
