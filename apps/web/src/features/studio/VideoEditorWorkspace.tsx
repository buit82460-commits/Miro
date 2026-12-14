"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Eye,
  Film,
  FolderKanban,
  Layers,
  Lock,
  Mic,
  Music,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Scissors,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Subtitles,
  Type,
  Undo2,
  Unlock,
  Volume2,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  FourDimStateBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import {
  TactileButton,
  TactileFormField,
  TactileInput,
  TactileMetaChip,
  TactileSemanticBadge,
} from '@/features/design-system/components/TactileCommonComponents';
import {
  useMiroScenario,
  type StudioTimelineClip,
} from '@/lib/scenario/kans377-scenario';
import { StudioService } from '@/lib/services/studio.service';

// Chuẩn hoá lỗi BE/BFF thành message đọc được (envelope FastAPI hoặc MiroApiError).
function friendlyBeError(e: unknown): string {
  if (e && typeof e === 'object') {
    const err = e as { message?: string; body?: { detail?: unknown; error?: { message?: string } } };
    const detail = err.body?.detail;
    if (typeof detail === 'string') return detail;
    if (detail && typeof detail === 'object') return JSON.stringify(detail).slice(0, 160);
    const em = err.body?.error?.message ?? err.message;
    if (em) return String(em).slice(0, 160);
  }
  return 'Không nối được BE :8770';
}

/* ============================================================================
   1. PERSISTENT EDITOR SESSION STATE (Preserves selection across /library <-> /editor)
   ============================================================================ */

interface PersistedClipOverride {
  label: string;
  startSec: number;
  durationSec: number;
  speed: number;
  scale: number;
  positionX: number;
  positionY: number;
  rotation: number;
  opacity: number;
  volumeDb: number;
  fadeInSec: number;
  subtitleText: string;
  locked: boolean;
}

let PERSISTED_EDITOR_STATE: {
  selectedClipId: string;
  playheadSec: number;
  zoomLevel: number;
  leftTab: LeftToolTabId;
  safeZoneVisible: boolean;
  aspectRatio: '9:16 (1080x1920)' | '16:9 (1920x1080)' | '1:1 (1080x1080)';
  saveState: 'Saved' | 'Unsaved changes' | 'Revision conflict';
  clipOverrides: Record<string, Partial<PersistedClipOverride>>;
} = {
  selectedClipId: 'clp-v2',
  playheadSec: 14.2,
  zoomLevel: 100,
  leftTab: 'media_bins',
  safeZoneVisible: true,
  aspectRatio: '9:16 (1080x1920)',
  saveState: 'Saved',
  clipOverrides: {},
};

type LeftToolTabId =
  | 'media_bins'
  | 'audio_stems'
  | 'tts_revoice'
  | 'subtitles'
  | 'text_overlays'
  | 'effects'
  | 'media_intel_shots'
  | 'templates';

const LEFT_TOOL_TABS: { id: LeftToolTabId; label: string; short: string; icon: React.ReactNode }[] = [
  { id: 'media_bins', label: '1. Media Bins (Kho KANS 377)', short: 'Media Bins', icon: <FolderKanban className="size-3.5" /> },
  { id: 'audio_stems', label: '2. Audio & Stems (Demucs/Beat)', short: 'Audio & Stems', icon: <Music className="size-3.5" /> },
  { id: 'tts_revoice', label: '3. TTS & Revoice (-14 LUFS)', short: 'TTS & Revoice', icon: <Mic className="size-3.5" /> },
  { id: 'subtitles', label: '4. Subtitles & Translation', short: 'Subtitles', icon: <Subtitles className="size-3.5" /> },
  { id: 'text_overlays', label: '5. Text & INCI Overlays', short: 'Text & Overlays', icon: <Type className="size-3.5" /> },
  { id: 'effects', label: '6. Effects & Transitions', short: 'FX & Transitions', icon: <Wand2 className="size-3.5" /> },
  { id: 'media_intel_shots', label: '7. Media Intel Shots (19)', short: 'Intel Shots', icon: <Eye className="size-3.5" /> },
  { id: 'templates', label: '8. Parameterized Templates', short: 'Templates', icon: <Layers className="size-3.5" /> },
];

const TRACK_ROWS: {
  id: StudioTimelineClip['track'];
  code: string;
  label: string;
}[] = [
  { id: 'video', code: 'V1', label: 'V1 · Video Track' },
  { id: 'overlay', code: 'O1', label: 'O1 · Overlay & Keyframes' },
  { id: 'subtitle', code: 'S1', label: 'S1 · Subtitles (VI/EN)' },
  { id: 'audio_voice', code: 'A1', label: 'A1 · Voiceover (TTS)' },
  { id: 'audio_bgm', code: 'A2', label: 'A2 · BGM Stem' },
];

/* ============================================================================
   2. VIDEO EDITOR WORKSPACE COMPONENT (FOCUSED EXPRESSION LEVEL)
   ============================================================================ */

export function VideoEditorWorkspace({ projectIdFromQuery }: { projectIdFromQuery?: string }) {
  const navigate = useNavigate();
  const {
    studioProjects,
    selectedStudioProject,
    setSelectedStudioProjectId,
    assets,
    mediaAnalyses,
    setResourcePickerOpen,
    setArtifactViewerOpen,
    fourDimPreset,
    setFourDimPreset,
  } = useMiroScenario();

  useEffect(() => {
    if (projectIdFromQuery && studioProjects.some((p) => p.id === projectIdFromQuery)) {
      setSelectedStudioProjectId(projectIdFromQuery);
    }
  }, [projectIdFromQuery, studioProjects, setSelectedStudioProjectId]);

  const currentProject = useMemo(() => {
    if (projectIdFromQuery) {
      const found = studioProjects.find((p) => p.id === projectIdFromQuery);
      if (found) return found;
    }
    return selectedStudioProject ?? studioProjects[0];
  }, [projectIdFromQuery, studioProjects, selectedStudioProject]);

  const baseClips = useMemo(
    () =>
      currentProject.timelineClips.length > 0
        ? currentProject.timelineClips
        : studioProjects[0].timelineClips,
    [currentProject.timelineClips, studioProjects]
  );

  // Local state initialized from module-level persistent cache (Reverse Flow Acceptance!)
  const [selectedClipId, setSelectedClipId] = useState<string>(PERSISTED_EDITOR_STATE.selectedClipId);
  const [playheadSec, setPlayheadSec] = useState<number>(PERSISTED_EDITOR_STATE.playheadSec);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(PERSISTED_EDITOR_STATE.zoomLevel);
  const [leftTab, setLeftTab] = useState<LeftToolTabId>(PERSISTED_EDITOR_STATE.leftTab);
  const [safeZoneVisible, setSafeZoneVisible] = useState<boolean>(PERSISTED_EDITOR_STATE.safeZoneVisible);
  const [aspectRatio, setAspectRatio] = useState<'9:16 (1080x1920)' | '16:9 (1920x1080)' | '1:1 (1080x1080)'>(
    PERSISTED_EDITOR_STATE.aspectRatio
  );
  const [saveState, setSaveState] = useState<'Saved' | 'Unsaved changes' | 'Revision conflict'>(
    PERSISTED_EDITOR_STATE.saveState
  );
  const [clipOverrides, setClipOverrides] = useState<Record<string, Partial<PersistedClipOverride>>>(
    PERSISTED_EDITOR_STATE.clipOverrides
  );
  const [lockedTracks, setLockedTracks] = useState<Record<string, boolean>>({});
  const [editorMsg, setEditorMsg] = useState<string>(
    'Sẵn sàng trên Timeline rev-4 · Mọi lệnh chỉnh sửa được gắn Expected Revision Guard (rev-4).'
  );
  const [editorSourceUrl, setEditorSourceUrl] = useState<string>('');
  const [extraClips, setExtraClips] = useState<StudioTimelineClip[]>([]);
  // UX-C: calm layout state — inspector gọn mặc định, panel phụ mở khi cần
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(false);
  const [leftWide, setLeftWide] = useState<boolean>(false);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [advOpen, setAdvOpen] = useState<boolean>(false);
  const [audioPanelOpen, setAudioPanelOpen] = useState<boolean>(false);
  const [subtitlePanelOpen, setSubtitlePanelOpen] = useState<boolean>(false);
  // Undo/Redo history stack for clipOverrides (cap 50, local session only)
  const [pastOverrides, setPastOverrides] = useState<Record<string, Partial<PersistedClipOverride>>[]>([]);
  const [futureOverrides, setFutureOverrides] = useState<Record<string, Partial<PersistedClipOverride>>[]>([]);
  const canUndo = pastOverrides.length > 0;
  const canRedo = futureOverrides.length > 0;
  // Async save state (loading + double-click guard)
  const [saving, setSaving] = useState<boolean>(false);
  const saveTimerRef = useRef<number | null>(null);
  // Expected Revision Guard baseline captured at mount (fingerprint compare before save)
  const expectedGuardRef = useRef<{ revision: string; fingerprint: string } | null>(null);

  // Clear pending save timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  // Capture Expected Revision Guard baseline on first load (fingerprint compare before save)
  useEffect(() => {
    if (expectedGuardRef.current === null) {
      expectedGuardRef.current = {
        revision: currentProject.revision,
        fingerprint: currentProject.fingerprint,
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync to persistent cache on every change so navigating to /library and back preserves everything
  useEffect(() => {
    PERSISTED_EDITOR_STATE = {
      selectedClipId,
      playheadSec,
      zoomLevel,
      leftTab,
      safeZoneVisible,
      aspectRatio,
      saveState,
      clipOverrides,
    };
  }, [selectedClipId, playheadSec, zoomLevel, leftTab, safeZoneVisible, aspectRatio, saveState, clipOverrides]);

  // Playback simulation timer
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setPlayheadSec((prev) => {
        const next = Number((prev + 0.4).toFixed(1));
        return next >= 48 ? 0 : next;
      });
    }, 400);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const allClips = useMemo(() => [...baseClips, ...extraClips], [baseClips, extraClips]);

  const selectedClip = useMemo(
    () => allClips.find((c) => c.id === selectedClipId) ?? allClips[0],
    [allClips, selectedClipId]
  );

  const selectedClipProps: PersistedClipOverride = useMemo(() => {
    const ov = clipOverrides[selectedClip.id] ?? {};
    return {
      label: ov.label ?? selectedClip.label,
      startSec: ov.startSec ?? selectedClip.startSec,
      durationSec: ov.durationSec ?? selectedClip.durationSec,
      speed: ov.speed ?? 1.0,
      scale: ov.scale ?? 100,
      positionX: ov.positionX ?? 0,
      positionY: ov.positionY ?? 0,
      rotation: ov.rotation ?? 0,
      opacity: ov.opacity ?? 100,
      volumeDb: ov.volumeDb ?? (selectedClip.track === 'audio_bgm' ? -26 : -14),
      fadeInSec: ov.fadeInSec ?? 0.5,
      subtitleText:
        ov.subtitleText ??
        'Tổ hợp 377 (Phenylethyl Resorcinol) + Tranexamic Acid + Niacinamide khóa 3 khâu sắc tố.',
      locked: ov.locked ?? Boolean(selectedClip.locked),
    };
  }, [selectedClip, clipOverrides]);

  const pushHistory = (snapshot: Record<string, Partial<PersistedClipOverride>>) => {
    setPastOverrides((prev) => [...prev.slice(-49), snapshot]);
    setFutureOverrides([]);
  };

  const updateSelectedClipProp = <K extends keyof PersistedClipOverride>(
    key: K,
    val: PersistedClipOverride[K]
  ) => {
    setClipOverrides((prev) => {
      pushHistory(prev);
      return {
        ...prev,
        [selectedClip.id]: {
          ...(prev[selectedClip.id] ?? {}),
          [key]: val,
        },
      };
    });
    setSaveState('Unsaved changes');
  };

  const handleUndo = () => {
    if (!canUndo) {
      setEditorMsg('Undo: Không còn bước chỉnh sửa nào để hoàn tác trong phiên này.');
      return;
    }
    setClipOverrides((prev) => {
      const next = pastOverrides[pastOverrides.length - 1];
      setFutureOverrides((f) => [prev, ...f].slice(0, 50));
      return next;
    });
    setPastOverrides((prev) => prev.slice(0, -1));
    setSaveState('Unsaved changes');
    setEditorMsg('Undo: Đã hoàn tác 1 bước chỉnh sửa clip (history stack phiên này).');
  };

  const handleRedo = () => {
    if (!canRedo) {
      setEditorMsg('Redo: Không còn bước nào để áp dụng lại.');
      return;
    }
    setClipOverrides((prev) => {
      const next = futureOverrides[0];
      setPastOverrides((p) => [...p.slice(-49), prev]);
      return next;
    });
    setFutureOverrides((prev) => prev.slice(1));
    setSaveState('Unsaved changes');
    setEditorMsg('Redo: Đã áp dụng lại 1 bước chỉnh sửa clip.');
  };

  const handleSaveCommit = () => {
    // Revision Guard: compare live fingerprint vs baseline captured at mount.
    // If project revision/fingerprint changed underneath us → conflict error UI, never fake-save.
    const baseline = expectedGuardRef.current;
    if (
      baseline &&
      (baseline.revision !== currentProject.revision ||
        baseline.fingerprint !== currentProject.fingerprint)
    ) {
      setSaveState('Revision conflict');
      setFourDimPreset('revision_conflict');
      setEditorMsg(
        `LỖI Revision Guard: project đã đổi từ ${baseline.revision} sang ${currentProject.revision} — KHÔNG lưu, hãy giải quyết conflict trước.`
      );
      return;
    }
    if (saving) return; // double-click guard
    setSaving(true);
    saveTimerRef.current = window.setTimeout(() => {
      setSaving(false);
      setSaveState('Saved');
      setPastOverrides([]);
      setFutureOverrides([]);
      expectedGuardRef.current = {
        revision: currentProject.revision,
        fingerprint: currentProject.fingerprint,
      };
      setEditorMsg(
        `Đã lưu thay đổi Clip "${selectedClipProps.label}" với Expected Revision Guard (${currentProject.revision} · ${currentProject.fingerprint.slice(0, 18)}…).`
      );
    }, 600);
  };

  const handleSplitSelectedClip = () => {
    const splitId = `${selectedClip.id}-part2`;
    if (extraClips.some((c) => c.id === splitId)) {
      setEditorMsg(`Clip ${selectedClip.id} đã được tách tại mốc ${playheadSec.toFixed(1)}s.`);
      return;
    }
    const halfDur = Math.max(2, Math.round(selectedClipProps.durationSec / 2));
    updateSelectedClipProp('durationSec', halfDur);
    setExtraClips((prev) => [
      ...prev,
      {
        id: splitId,
        track: selectedClip.track,
        label: `${selectedClipProps.label} (Split B)`,
        startSec: selectedClipProps.startSec + halfDur,
        durationSec: halfDur,
        sourceAssetId: selectedClip.sourceAssetId,
        color: selectedClip.color,
      },
    ]);
    setSaveState('Unsaved changes');
    setEditorMsg(`Đã cắt đôi clip "${selectedClipProps.label}" tại mốc ${playheadSec.toFixed(1)}s.`);
  };

  // video_id BE cho các lệnh studio thật (timeline-open/preview-frame/...):
  // ưu tiên ?project= trên URL (project BE dạng project-*), fallback id project local.
  const beVideoId = projectIdFromQuery ?? currentProject.id;

  const handleTimelineOpen = () => {
    setEditorMsg(`Đang mở multitrack qua BE POST /studio/timeline/open (${beVideoId})…`);
    void (async () => {
      try {
        const data = await StudioService.timelineOpen(beVideoId);
        setEditorMsg(
          `BE timeline/open: ${data.message ?? data.status ?? 'ok'} — ${JSON.stringify(data).slice(0, 140)}`,
        );
      } catch (e) {
        setEditorMsg(`BE timeline/open thất bại: ${friendlyBeError(e)}`);
      }
    })();
  };

  const handleResolveSource = () => {
    const source = editorSourceUrl.trim();
    if (!source) { setEditorMsg('Cần nhập Source URL trước khi Resolve.'); return; }
    void (async () => {
      try {
        const data = await StudioService.resolve(source);
        setEditorMsg(`BE resolve: ${JSON.stringify(data)}`);
      } catch (e) {
        setEditorMsg(`Resolve BE thất bại: ${friendlyBeError(e)}`);
      }
    })();
  };

  const handlePlatformSource = () => {
    const source = editorSourceUrl.trim();
    if (!source) { setEditorMsg('Cần nhập Source URL trước khi kiểm tra Platform.'); return; }
    void (async () => {
      try {
        const data = await StudioService.platform(source);
        setEditorMsg(`BE platform: ${JSON.stringify(data)}`);
      } catch (e) {
        setEditorMsg(`Platform BE thất bại: ${friendlyBeError(e)}`);
      }
    })();
  };

  const handlePreviewFrame = (t: number) => {
    void (async () => {
      try {
        const data = await StudioService.previewFrame(beVideoId, { t });
        setEditorMsg(
          `BE preview/frame @${t}s: ${data.message ?? data.status ?? 'ok'} — ${JSON.stringify(data).slice(0, 140)}`,
        );
      } catch (e) {
        setEditorMsg(`BE preview/frame thất bại: ${friendlyBeError(e)}`);
      }
    })();
  };

  const primaryAnalysis = mediaAnalyses.find((a) => a.id === 'ana-kans-01') ?? mediaAnalyses[0];
  const timelineRef = useRef<HTMLDivElement | null>(null);

  const handleTimelineRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const newTime = Number((ratio * 45).toFixed(1));
    setPlayheadSec(newTime);
  };

  return (
    <div
      className="p-3 sm:p-4 space-y-3 max-w-[1720px] mx-auto select-none"
      data-testid="editor-root"
    >
      {/* Compact 4-Dim State Bar for Focused Mode */}
      <FourDimStateBar
        screenTitle="Video Editor (Focused 5-Zone Timeline)"
        maturity="Verified"
        track="Track A"
        compact
        customDomainLabel={`Editor · ${currentProject.id} · ${currentProject.revision} (${saveState})`}
        customEvidenceLabel={`Clip Selected: ${selectedClip.id} @ ${playheadSec.toFixed(1)}s`}
      />

      {/* ====================================================================
          ZONE 1: TOP EDITOR TOOLBAR
          ==================================================================== */}
      <div className="ds-tactile-card px-4 py-2.5 bg-[#FEFDFA] flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Back to Studio without losing state + Project Title & Revision/SHA */}
        <div className="flex flex-wrap items-center gap-2.5">
          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<ArrowLeft className="size-3.5" />}
            data-testid="back-to-studio"
            onClick={() => navigate(`/studio/projects/${currentProject.id}`)}
          >
            ← Quay lại Studio (Giữ State)
          </TactileButton>
          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<Layers className="size-3.5" />}
            data-testid="studio-timeline-open"
            onClick={handleTimelineOpen}
          >
            Mở Multitrack (BE)
          </TactileButton>
          <div className="w-56">
            <TactileInput
              value={editorSourceUrl}
              onChange={(e) => setEditorSourceUrl(e.target.value)}
              placeholder="Source URL (resolve/platform)..."
            />
          </div>
          <TactileButton
            variant="tactile-pill"
            size="xs"
            data-testid="studio-resolve"
            disabled={!editorSourceUrl.trim()}
            title={!editorSourceUrl.trim() ? 'Nhập Source URL trước' : 'GET /studio/resolve'}
            onClick={handleResolveSource}
          >
            Resolve (BE)
          </TactileButton>
          <TactileButton
            variant="tactile-pill"
            size="xs"
            data-testid="studio-platform"
            disabled={!editorSourceUrl.trim()}
            title={!editorSourceUrl.trim() ? 'Nhập Source URL trước' : 'GET /studio/platform'}
            onClick={handlePlatformSource}
          >
            Platform (BE)
          </TactileButton>

          <div className="flex items-center gap-2">
            <h1
              data-testid="editor-title"
              className="text-[15px] font-extrabold text-[#1D1C27] tracking-tight"
            >
              {currentProject.id}: {currentProject.title}.
            </h1>
            <TactileMetaChip label="Revision" value={currentProject.revision} highlight />
            <TactileMetaChip label="SHA-256" value={`${currentProject.fingerprint.slice(0, 19)}…`} />
          </div>

          {/* Save State Indicator */}
          <TactileSemanticBadge
            tone={
              saveState === 'Saved'
                ? 'success'
                : saveState === 'Revision conflict'
                ? 'error'
                : 'approval'
            }
          >
            {saveState === 'Saved'
              ? 'Saved local (Demo — chưa persist BE)'
              : saveState === 'Revision conflict'
              ? 'Revision Conflict (rev-3 vs rev-4)'
              : 'Unsaved changes'}
          </TactileSemanticBadge>
        </div>

        {/* Right: Undo, Redo, Save, Conflict Sim, Preview, Render & Export, Handoff to Publishing */}
        <div className="flex flex-wrap items-center gap-1.5">
          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<Undo2 className="size-3.5" />}
            data-testid="studio-timeline-undo"
            disabled={!canUndo}
            onClick={handleUndo}
            title={canUndo ? `Hoàn tác (${pastOverrides.length} bước trong history)` : 'Không còn bước nào để hoàn tác'}
          >
            Undo{canUndo ? ` (${pastOverrides.length})` : ''}
          </TactileButton>
          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<Redo2 className="size-3.5" />}
            data-testid="studio-timeline-redo"
            disabled={!canRedo}
            onClick={handleRedo}
            title={canRedo ? `Áp dụng lại (${futureOverrides.length} bước)` : 'Không còn bước nào để áp dụng lại'}
          >
            Redo{canRedo ? ` (${futureOverrides.length})` : ''}
          </TactileButton>
          <TactileButton
            variant="tactile-pill"
            size="xs"
            onClick={() => {
              const nextState =
                saveState === 'Revision conflict' ? 'Saved' : 'Revision conflict';
              setSaveState(nextState);
              if (nextState === 'Revision conflict') {
                setFourDimPreset('revision_conflict');
                setEditorMsg(
                  'Cảnh báo Xung đột Phiên bản: Expected rev-3 nhưng project đang ở rev-4. Đã khóa tự động ghi đè!'
                );
              } else {
                setFourDimPreset('normal');
                setEditorMsg('Đã đồng bộ lại Expected Revision Guard về rev-4.');
              }
            }}
          >
            {saveState === 'Revision conflict' ? 'Giải quyết Conflict' : 'Mô phỏng Conflict'}
          </TactileButton>
          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<Play className="size-3.5" />}
            data-testid="render-preview"
            onClick={() => {
              setIsPlaying((p) => !p);
              handlePreviewFrame(playheadSec);
            }}
          >
            {isPlaying ? 'Tạm dừng' : 'Preview'}
          </TactileButton>
          <TactileButton
            variant="primary-ink"
            size="xs"
            icon={<Film className="size-3.5" />}
            data-testid="render-final"
            onClick={() => navigate('/studio/renders')}
          >
            Render & Export
          </TactileButton>
          <TactileButton
            variant="warm-bronze"
            size="xs"
            icon={<Send className="size-3.5" />}
            data-testid="approve-project"
            onClick={() => navigate('/publishing/compose')}
          >
            Handoff to Publishing
          </TactileButton>
        </div>
      </div>

      {/* Status message bar */}
      <div
        data-testid="editor-msg"
        className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[12px]"
      >
        <div className="flex items-center gap-2 text-[#1D1C27] font-medium">
          <ShieldCheck className="size-4 text-[#185C37] shrink-0" />
          <span>{editorMsg}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/library')}
            className="text-[11.5px] font-extrabold text-[#6E582C] underline cursor-pointer"
          >
            Sang /library kiểm tra Reverse Flow →
          </button>
        </div>
      </div>

      {/* ====================================================================
          ZONES 2, 3, 4: 3-COLUMN WORKSPACE (Left Tools · Center Canvas · Right Inspector)
          ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* ------------------------------------------------------------------
            ZONE 2: LEFT WORKSPACE PANEL (8 Tabs covering 21 Studio Operations)
            Collapsible + resize (mặc định gọn, mở rộng khi cần)
            ------------------------------------------------------------------ */}
        <div
          className={`ds-tactile-card p-3.5 bg-[#FEFDFA] flex flex-col justify-between gap-3 transition-all ${
            leftCollapsed ? 'lg:col-span-1' : leftWide ? 'lg:col-span-5' : 'lg:col-span-4'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                {leftCollapsed ? 'TOOLS' : 'LEFT WORKSPACE · 8 TOOL TABS (21 STUDIO OPS)'}
              </span>
              <div className="flex items-center gap-1.5">
                {!leftCollapsed && (
                  <TactileMetaChip label="Active" value={LEFT_TOOL_TABS.find((t) => t.id === leftTab)?.short ?? ''} highlight />
                )}
                {!leftCollapsed && (
                  <button
                    type="button"
                    onClick={() => setLeftWide((v) => !v)}
                    title={leftWide ? 'Thu hẹp panel công cụ' : 'Mở rộng panel công cụ'}
                    className="px-2 py-0.5 rounded-full bg-[#FAF5EC] text-[#4E4A40] border border-[#CFC4B0] text-[11px] font-bold hover:bg-[#EFE5D0] cursor-pointer"
                  >
                    {leftWide ? 'Thu hẹp' : 'Mở rộng'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLeftCollapsed((v) => !v)}
                  title={leftCollapsed ? 'Mở panel công cụ' : 'Thu gọn panel công cụ'}
                  aria-expanded={!leftCollapsed}
                  className="px-2 py-0.5 rounded-full bg-[#FEFDFA] text-[#4E4A40] border border-[#CFC4B0] text-[11px] font-bold hover:bg-[#EFE5D0] cursor-pointer flex items-center gap-1"
                >
                  <ChevronDown className={`size-3.5 transition-transform ${leftCollapsed ? '-rotate-90' : ''}`} />
                  {leftCollapsed ? 'Mở tools' : 'Thu gọn'}
                </button>
              </div>
            </div>
            {!leftCollapsed && (
            <>

            {/* 8 Tool Tabs Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" data-testid="editor-left-tabs">
              {LEFT_TOOL_TABS.map((tab) => {
                const active = leftTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`editor-tab-${tab.id}`}
                    onClick={() => setLeftTab(tab.id)}
                    className={`px-2 py-1.5 rounded-xl text-[11.5px] font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27] shadow-[0_2px_0_#6E582C]'
                        : 'bg-[#FAF5EC] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#EFE5D0]'
                    }`}
                  >
                    {tab.icon}
                    <span className="truncate">{tab.short}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab 1: Media Bins */}
            {leftTab === 'media_bins' && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-extrabold text-[#1D1C27]">
                    Kho Tài Nguyên Chiến Dịch KANS 377 ({assets.length})
                  </h3>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    onClick={() => setResourcePickerOpen(true)}
                  >
                    + Mở Resource Picker
                  </TactileButton>
                </div>
                <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
                  {assets.map((ast) => (
                    <div
                      key={ast.id}
                      className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[12.5px] font-extrabold text-[#1D1C27] leading-snug">
                          {ast.title}
                        </span>
                        <TactileSemanticBadge
                          tone={
                            ast.status === 'verified'
                              ? 'success'
                              : ast.status === 'missing_file'
                              ? 'error'
                              : 'warning'
                          }
                          dot={false}
                        >
                          {ast.kind}
                        </TactileSemanticBadge>
                      </div>
                      <p className="text-[11px] font-mono text-[#7C7465]">
                        {ast.id} · {ast.sizeLabel} {ast.duration ? `· ${ast.duration}` : ''}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/library/assets/${ast.id}`)}
                          className="text-[11px] font-bold text-[#6E582C] underline cursor-pointer"
                        >
                          Xem trong Library
                        </button>
                        <TactileButton
                          variant="primary-ink"
                          size="xs"
                          onClick={() => {
                            const newClipId = `clp-add-${Date.now().toString().slice(-3)}`;
                            setExtraClips((prev) => [
                              ...prev,
                              {
                                id: newClipId,
                                track: ast.kind === 'audio' ? 'audio_voice' : 'video',
                                label: ast.title.slice(0, 28),
                                startSec: Math.round(playheadSec),
                                durationSec: 8,
                                sourceAssetId: ast.id,
                                color: '#F1D1DB',
                              },
                            ]);
                            setSelectedClipId(newClipId);
                            setSaveState('Unsaved changes');
                            setEditorMsg(`Đã chèn "${ast.title}" vào Timeline tại giây ${playheadSec.toFixed(1)}s.`);
                          }}
                        >
                          + Đưa xuống Timeline
                        </TactileButton>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 2: Audio & Stems */}
            {leftTab === 'audio_stems' && (
              <div className="space-y-3 pt-1">
                <h3 className="text-[13.5px] font-extrabold text-[#1D1C27]">
                  Tách Nhạc/Lời (Demucs), Đo Nhịp (Beat Detection) & Audio FX
                </h3>
                <div className="space-y-2">
                  {primaryAnalysis.audioStems.map((st) => (
                    <div
                      key={st.id}
                      className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="text-[12.5px] text-[#1D1C27]">{st.name}</strong>
                        <TactileSemanticBadge tone="success">{st.status}</TactileSemanticBadge>
                      </div>
                      <p className="text-[11.5px] text-[#4E4A40]">{st.notes}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    data-testid="studio-separate"
                    onClick={() =>
                      setEditorMsg('[demo] Demucs Stem Separation (mô phỏng): tách Vocal (-14 LUFS) và BGM (-26 LUFS) — chưa xử lý media thật.'
                      )
                    }
                  >
                    Tách nhạc (Demucs) (demo)
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    data-testid="studio-beat"
                    onClick={() =>
                      setEditorMsg('[demo] Beat Detection (mô phỏng): 118 BPM · 16 markers — chưa phân tích media thật.')
                    }
                  >
                    Phân tích nhịp (118 BPM) (demo)
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    data-testid="studio-audiofx"
                    onClick={() =>
                      setEditorMsg('[demo] AudioFX (mô phỏng): Auto-Ducking (-12dB BGM) + Warm EQ — chưa render media thật.')
                    }
                  >
                    AudioFX: Auto-Ducking (demo)
                  </TactileButton>
                </div>
              </div>
            )}

            {/* Tab 3: TTS & Revoice */}
            {leftTab === 'tts_revoice' && (
              <div className="space-y-3 pt-1">
                <h3 className="text-[13.5px] font-extrabold text-[#1D1C27]">
                  Tạo Giọng Đọc AI (TTS & Revoice Chuẩn Khoa Học Da Liễu)
                </h3>
                <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-2 text-[12px]">
                  <div>
                    <strong>Model giọng:</strong> Miro Neural TTS · Nữ Hà Nội (Điềm tĩnh, Rõ thuật ngữ INCI)
                  </div>
                  <div>
                    <strong>Mức chuẩn hóa:</strong> -14.0 LUFS · Tốc độ 1.05x
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <TactileButton
                    variant="primary-ink"
                    size="xs"
                    data-testid="studio-render"
                    onClick={() => {
                      setSelectedClipId('clp-a1');
                      setEditorMsg('[demo] TTS + Mix (mô phỏng): track A1 Voiceover_KhoaHoc_DaLieu_v2 (-14 LUFS) — chưa tổng hợp giọng thật.');
                    }}
                  >
                    TTS + Mix vào Track A1 (demo)
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    onClick={() => setEditorMsg('[demo] Auto-Sync Timing (mô phỏng): 16 câu thoại ↔ 16 shots Track V1 — chưa xử lý media thật.')}
                  >
                    Auto-Sync Timing với V1 (demo)
                  </TactileButton>
                </div>
              </div>
            )}

            {/* Tab 4: Subtitles & Translation */}
            {leftTab === 'subtitles' && (
              <div className="space-y-2.5 pt-1" data-testid="studio-dub">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-extrabold text-[#1D1C27]">
                    Phụ Đề Song Ngữ VI/INCI Theo Mốc Thời Gian (SRT)
                  </h3>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    data-testid="studio-srt-export"
                    onClick={() => setEditorMsg('[demo] Export SRT (mô phỏng): KANS_377_rev4_subtitles.srt (16 câu) — chưa ghi file thật.')}
                  >
                    Export SRT (demo)
                  </TactileButton>
                </div>
                <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-1">
                  {currentProject.shotMappings.map((sm) => (
                    <div
                      key={sm.shotNumber}
                      onClick={() => {
                        setSelectedClipId('clp-s1');
                        updateSelectedClipProp('subtitleText', sm.voiceover);
                        setEditorMsg(`Đang chỉnh phụ đề Shot #${sm.shotNumber} (${sm.timecode}).`);
                      }}
                      className="rounded-xl bg-[#FAF5EC] hover:bg-[#EFE5D0] border border-[#CFC4B0] p-2.5 cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#6E582C]">
                        <span>Câu #{sm.shotNumber} · {sm.timecode}</span>
                        <span>{sm.sourceShotId}</span>
                      </div>
                      <p className="text-[12px] font-bold text-[#1D1C27] leading-snug">
                        {sm.voiceover}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 5: Text & Overlays */}
            {leftTab === 'text_overlays' && (
              <div className="space-y-3 pt-1">
                <h3 className="text-[13.5px] font-extrabold text-[#1D1C27]">
                  Thẻ Đồ Họa Hoạt Chất (INCI Graphic Cards & Keyframes)
                </h3>
                <div className="space-y-2">
                  {[
                    'Thẻ Infographic: 377 + Tranexamic + Niacinamide (08s–19s)',
                    'Badge Cảnh báo: Luôn thoa kem chống nắng ban ngày (34s–48s)',
                    'Nhãn Kiểm chứng: Thấm ráo mịn sau 15 giây (20s–32s)',
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-2.5 flex items-center justify-between gap-2 text-[12px]"
                    >
                      <span className="font-bold text-[#1D1C27]">{item}</span>
                      <TactileButton
                        variant="tactile-pill"
                        size="xs"
                        onClick={() => {
                          setSelectedClipId('clp-o1');
                          setEditorMsg(`Đã chọn lớp Overlay: ${item}`);
                        }}
                      >
                        Chỉnh trên O1
                      </TactileButton>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 6: Effects & Transitions */}
            {leftTab === 'effects' && (
              <div className="space-y-3 pt-1">
                <h3 className="text-[13.5px] font-extrabold text-[#1D1C27]">
                  Hiệu Ứng Hình Ảnh, Chuyển Cảnh & Motion Tracking ROI
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    data-testid="studio-fx-glow"
                    onClick={() => setEditorMsg('[demo] Warm Paper Glow 0.35 (mô phỏng preview) — chưa render media thật.')}
                  >
                    Warm Paper Glow (demo)
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    data-testid="studio-fx-chroma"
                    onClick={() => setEditorMsg('[demo] Chroma Key (mô phỏng): tách nền thẻ đồ họa — chưa render media thật.')}
                  >
                    Chroma-Key (demo)
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    data-testid="studio-fx-slide"
                    onClick={() => setEditorMsg('[demo] Paper Slide 0.4s (mô phỏng) giữa Shot 1↔2 — chưa render media thật.')}
                  >
                    Paper Slide (demo)
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    data-testid="studio-track"
                    onClick={() => setEditorMsg('[demo] Tracking ROI (mô phỏng): thẻ INCI bám lọ serum — chưa tracking media thật.')}
                  >
                    Tracking ROI (demo)
                  </TactileButton>
                </div>
              </div>
            )}

            {/* Tab 7: Media Intel Shots (ana-kans-01) */}
            {leftTab === 'media_intel_shots' && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-extrabold text-[#1D1C27]">
                    Shots Đã Phân Tích Từ `ana-kans-01` ({primaryAnalysis.shots.length}/19 mẫu)
                  </h3>
                  <TactileMetaChip label="Level 2" value="Verified" highlight />
                </div>
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {primaryAnalysis.shots.map((sh) => (
                    <div
                      key={sh.id}
                      className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <strong className="text-[#6E582C]">
                          Shot #{sh.shotIndex} ({sh.startTime}–{sh.endTime})
                        </strong>
                        <TactileSemanticBadge
                          tone={sh.epistemicTag === 'observed' ? 'success' : 'info'}
                          dot={false}
                        >
                          {sh.epistemicTag}
                        </TactileSemanticBadge>
                      </div>
                      <p className="text-[12px] font-bold text-[#1D1C27]">{sh.shotType}</p>
                      <p className="text-[11px] font-mono text-[#185C37]">OCR: {sh.ocrText}</p>
                      <div className="pt-1 flex justify-end">
                        <TactileButton
                          variant="primary-ink"
                          size="xs"
                          onClick={() => {
                            const newId = `clp-intel-${sh.id}`;
                            if (!allClips.some((c) => c.id === newId)) {
                              setExtraClips((prev) => [
                                ...prev,
                                {
                                  id: newId,
                                  track: 'video',
                                  label: `Intel ${sh.id}: ${sh.shotType.slice(0, 22)}`,
                                  startSec: Math.round(playheadSec),
                                  durationSec: sh.durationSec,
                                  sourceAssetId: 'ast-kans-kol-01',
                                  color: '#CBE3D3',
                                },
                              ]);
                            }
                            setSelectedClipId(newId);
                            setSaveState('Unsaved changes');
                            setEditorMsg(`Đã kéo Shot #${sh.shotIndex} (${sh.ocrText}) từ ana-kans-01 xuống Track V1.`);
                          }}
                        >
                          + Kéo vào Track V1
                        </TactileButton>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 8: Parameterized Templates */}
            {leftTab === 'templates' && (
              <div className="space-y-2.5 pt-1">
                <h3 className="text-[13.5px] font-extrabold text-[#1D1C27]">
                  Mẫu Dựng Tham Số Hóa (Parameterized Batch Templates)
                </h3>
                <div className="space-y-2">
                  {[
                    {
                      id: 'tpl-01',
                      name: 'KANS 377 Scientific Reviewer (48s · 16 Shots)',
                      desc: 'Cấu trúc: 3s Macro Hook → 12s Sơ đồ 377 → 15s Texture Swatch → 18s Routine & Safety.',
                    },
                    {
                      id: 'tpl-02',
                      name: 'Threads Rapid Ingredient Card (30s · 10 Shots)',
                      desc: 'Tối ưu đọc không tiếng trên bảng tin Threads @kemkhongta với chữ INCI cỡ lớn.',
                    },
                  ].map((tpl) => (
                    <div
                      key={tpl.id}
                      className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1.5"
                    >
                      <h4 className="text-[12.5px] font-extrabold text-[#1D1C27]">{tpl.name}</h4>
                      <p className="text-[11.5px] text-[#4E4A40]">{tpl.desc}</p>
                      <TactileButton
                        variant="tactile-pill"
                        size="xs"
                        onClick={() => setEditorMsg(`[demo] Template (mô phỏng): ${tpl.name} — chưa áp cấu trúc thật vào Timeline.`)}
                      >
                        Áp dụng Template (demo)
                      </TactileButton>
                    </div>
                  ))}
                </div>
              </div>
            )}
            </>
            )}
          </div>

          {!leftCollapsed && (
          <div className="pt-2 border-t border-[#DED6C6] flex items-center justify-between text-[11px] text-[#7C7465]">
            <span>Adapter: <code className="font-mono font-bold">miro/media_intel</code></span>
            <span>Không gọi cv2 trực tiếp</span>
          </div>
          )}
        </div>

        {/* ------------------------------------------------------------------
            ZONE 3: CENTER VIDEO CANVAS & PREVIEW (9:16 Vertical + Safe Zone)
            ------------------------------------------------------------------ */}
        <div
          data-testid="preview"
          className="lg:col-span-4 ds-tactile-card p-3.5 ds-texture-graph bg-[#FAF5EC] flex flex-col justify-between gap-3"
        >
          {/* Canvas Top Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded bg-[#1D1C27] text-[#FEFDFA] font-mono text-[11px] font-extrabold">
                {aspectRatio}
              </span>
              <button
                type="button"
                data-testid="studio-canvas"
                onClick={() =>
                  setAspectRatio((prev) =>
                    prev === '9:16 (1080x1920)'
                      ? '16:9 (1920x1080)'
                      : prev === '16:9 (1920x1080)'
                      ? '1:1 (1080x1080)'
                      : '9:16 (1080x1920)'
                  )
                }
                className="px-2 py-0.5 rounded-full bg-[#FEFDFA] border border-[#CFC4B0] text-[11px] font-bold text-[#4E4A40] hover:bg-[#EFE5D0] cursor-pointer"
              >
                Đổi tỷ lệ
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSafeZoneVisible((v) => !v)}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border cursor-pointer ${
                safeZoneVisible
                  ? 'bg-[#6E582C] text-[#FEFDFA] border-[#6E582C]'
                  : 'bg-[#FEFDFA] text-[#4E4A40] border-[#CFC4B0]'
              }`}
            >
              Safe Zone TikTok/Threads: {safeZoneVisible ? 'BẬT' : 'TẮT'}
            </button>
          </div>

          {/* 9:16 Vertical Video Preview Frame */}
          <div className="mx-auto w-full max-w-[260px] aspect-[9/16] rounded-[22px] bg-[#1D1C27] text-[#FEFDFA] border-[3px] border-[#6E582C] shadow-[0_10px_28px_rgba(29,28,39,0.22)] relative overflow-hidden flex flex-col justify-between p-3.5">
            {/* Safe Zone Dashed Overlay */}
            {safeZoneVisible && (
              <div className="absolute inset-4 border border-dashed border-[#F6D365]/65 rounded-xl pointer-events-none flex flex-col justify-between p-2">
                <span className="text-[9.5px] font-mono text-[#F6D365] uppercase">
                  TikTok / Threads Top Safe Zone
                </span>
                <span className="text-[9.5px] font-mono text-[#F6D365] uppercase text-right">
                  Caption & Action Icons Safe Margin
                </span>
              </div>
            )}

            {/* Top HUD inside Video Frame */}
            <div className="relative z-10 flex items-center justify-between text-[10.5px] font-mono">
              <span className="px-2 py-0.5 rounded bg-[#571A30] text-[#F1D1DB] font-bold">
                KANS 377 · {currentProject.revision}
              </span>
              <span data-testid="render-status" className="px-2 py-0.5 rounded bg-black/50 text-[#E8DBBE]">
                60 FPS · Verified
              </span>
            </div>

            {/* Center Visual Representation of Active Clip */}
            <div className="relative z-10 my-auto text-center space-y-2.5 px-2">
              <div className="w-16 h-16 rounded-2xl bg-[#F1D1DB]/20 border border-[#D686A1] mx-auto flex items-center justify-center">
                <Film className="size-8 text-[#F1D1DB]" />
              </div>
              <div className="space-y-1">
                <span className="px-2 py-0.5 rounded-full bg-[#6E582C] text-[#FEFDFA] font-mono text-[10px] font-extrabold">
                  {selectedClip.id} ({selectedClip.track.toUpperCase()})
                </span>
                <p className="text-[13px] font-extrabold text-[#FEFDFA] leading-snug">
                  {selectedClipProps.label}
                </p>
                <p className="text-[10.5px] font-mono text-[#E8DBBE]">
                  Scale: {selectedClipProps.scale}% · Pos: ({selectedClipProps.positionX}, {selectedClipProps.positionY}) · Speed: {selectedClipProps.speed}x
                </p>
              </div>

              {/* INCI Graphic Overlay Badge */}
              <div className="rounded-xl bg-[#F7ECD5] text-[#1D1C27] border border-[#D4B26A] px-2.5 py-1.5 text-[11px] font-extrabold shadow-md">
                377 (Phenylethyl Resorcinol) + Tranexamic Acid + Niacinamide 5%
              </div>
            </div>

            {/* Live Subtitle Overlay Layer at Bottom */}
            <div className="relative z-10 space-y-1.5">
              <div className="rounded-xl bg-black/75 border border-white/25 px-3 py-2 text-center">
                <p className="text-[11.5px] font-bold text-[#FEFDFA] leading-snug">
                  {selectedClipProps.subtitleText}
                </p>
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-[#E8DBBE] px-1">
                <span>LUFS: {selectedClipProps.volumeDb} dB</span>
                <span>SHA: {currentProject.fingerprint.slice(7, 15)}</span>
              </div>
            </div>
          </div>

          {/* Transport Controls & Timecode Bar */}
          <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <TactileButton
                  variant="tactile-pill"
                  size="xs"
                  data-testid="playhead-back"
                  onClick={() => setPlayheadSec((v) => Math.max(0, Number((v - 1).toFixed(1))))}
                >
                  ⏮ -1s
                </TactileButton>
                <TactileButton
                  variant="primary-ink"
                  size="xs"
                  icon={isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                  onClick={() => setIsPlaying((p) => !p)}
                >
                  {isPlaying ? 'Pause' : 'Play'}
                </TactileButton>
                <TactileButton
                  variant="tactile-pill"
                  size="xs"
                  data-testid="playhead-fwd"
                  onClick={() => setPlayheadSec((v) => Math.min(45, Number((v + 1).toFixed(1))))}
                >
                  +1s ⏭
                </TactileButton>
              </div>

              <span
                data-testid="playhead-value"
                className="font-mono text-[12.5px] font-extrabold text-[#1D1C27] tabular-nums"
              >
                00:{playheadSec.toFixed(1).padStart(4, '0')} / 00:45.0
              </span>
            </div>

            {/* Interactive Seek Bar */}
            <div
              onClick={handleTimelineRulerClick}
              className="h-2.5 rounded-full bg-[#E8DFCE] border border-[#CFC4B0] relative cursor-pointer overflow-hidden"
              title="Click để di chuyển kim Playhead"
            >
              <div
                className="h-full bg-[#6E582C] transition-all"
                style={{ width: `${Math.min(100, (playheadSec / 45) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------
            ZONE 4: RIGHT OBJECT INSPECTOR — gọn mặc định, mở theo selection
            Audio/Subtitle tách panel riêng; undo/redo + revision guard giữ logic
            ------------------------------------------------------------------ */}
        <div
          data-testid="inspector"
          className="lg:col-span-4 ds-tactile-card p-3.5 bg-[#FEFDFA] flex flex-col justify-between gap-3"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#DED6C6] pb-2 gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                  RIGHT OBJECT INSPECTOR
                </span>
                <h3 className="text-[15px] font-extrabold text-[#1D1C27] truncate">
                  Thuộc tính Clip: {selectedClip.id}.
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <TactileSemanticBadge tone={selectedClipProps.locked ? 'approval' : 'info'}>
                  {selectedClipProps.locked ? 'Locked Clip' : selectedClip.track.toUpperCase()}
                </TactileSemanticBadge>
                <button
                  type="button"
                  onClick={() => setInspectorOpen((v) => !v)}
                  aria-expanded={inspectorOpen}
                  title={inspectorOpen ? 'Thu gọn inspector' : 'Mở chi tiết inspector'}
                  className="px-2 py-0.5 rounded-full bg-[#FAF5EC] text-[#4E4A40] border border-[#CFC4B0] text-[11px] font-bold hover:bg-[#EFE5D0] cursor-pointer flex items-center gap-1"
                >
                  <ChevronDown className={`size-3.5 transition-transform ${inspectorOpen ? 'rotate-180' : ''}`} />
                  {inspectorOpen ? 'Thu gọn' : 'Chi tiết'}
                </button>
              </div>
            </div>

            {/* Tóm tắt gọn luôn hiển thị */}
            <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-2.5 text-[12px] flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#1D1C27] truncate">{selectedClipProps.label}</span>
              <span className="font-mono text-[11px] text-[#6E582C]">
                {selectedClipProps.startSec}s · {selectedClipProps.durationSec}s · {selectedClipProps.speed}x
              </span>
            </div>

            {inspectorOpen && (
            <>
            {/* 1. Clip Label & Timing (Start, Duration, Speed) */}
            <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-2.5">
              <span className="text-[11.5px] font-extrabold uppercase text-[#6E582C] block">
                1. Timing (Start · Duration · Speed)
              </span>
              <TactileFormField label="Nhãn Clip trên Timeline">
                <TactileInput
                  value={selectedClipProps.label}
                  onChange={(e) => updateSelectedClipProp('label', e.target.value)}
                />
              </TactileFormField>
              <div className="grid grid-cols-3 gap-2">
                <TactileFormField label="Start (s)">
                  <TactileInput
                    data-testid="sub-start"
                    type="number"
                    step="0.5"
                    value={String(selectedClipProps.startSec)}
                    onChange={(e) => updateSelectedClipProp('startSec', Number(e.target.value))}
                  />
                </TactileFormField>
                <TactileFormField label="Duration (s)">
                  <TactileInput
                    data-testid="sub-end"
                    type="number"
                    step="0.5"
                    value={String(selectedClipProps.durationSec)}
                    onChange={(e) => updateSelectedClipProp('durationSec', Number(e.target.value))}
                  />
                </TactileFormField>
                <TactileFormField label="Speed (x)">
                  <TactileInput
                    type="number"
                    step="0.05"
                    value={String(selectedClipProps.speed)}
                    onChange={(e) => updateSelectedClipProp('speed', Number(e.target.value))}
                  />
                </TactileFormField>
              </div>
            </div>

            {/* 2. Transform — collapsible nâng cao */}
            <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-2">
              <button
                type="button"
                onClick={() => setAdvOpen((v) => !v)}
                aria-expanded={advOpen}
                className="w-full flex items-center justify-between text-[11.5px] font-extrabold uppercase text-[#6E582C] cursor-pointer"
              >
                <span>2. Transform (Position · Scale · Rotation · Opacity)</span>
                <ChevronDown className={`size-3.5 transition-transform ${advOpen ? 'rotate-180' : ''}`} />
              </button>
              {advOpen && (
              <div className="grid grid-cols-4 gap-2">
                <TactileFormField label="Scale (%)">
                  <TactileInput
                    type="number"
                    value={String(selectedClipProps.scale)}
                    onChange={(e) => updateSelectedClipProp('scale', Number(e.target.value))}
                  />
                </TactileFormField>
                <TactileFormField label="Pos X">
                  <TactileInput
                    type="number"
                    value={String(selectedClipProps.positionX)}
                    onChange={(e) => updateSelectedClipProp('positionX', Number(e.target.value))}
                  />
                </TactileFormField>
                <TactileFormField label="Rotate (°)">
                  <TactileInput
                    type="number"
                    value={String(selectedClipProps.rotation)}
                    onChange={(e) => updateSelectedClipProp('rotation', Number(e.target.value))}
                  />
                </TactileFormField>
                <TactileFormField label="Opacity (%)">
                  <TactileInput
                    type="number"
                    value={String(selectedClipProps.opacity)}
                    onChange={(e) => updateSelectedClipProp('opacity', Number(e.target.value))}
                  />
                </TactileFormField>
              </div>
              )}
            </div>

            {/* 3a. Audio — panel riêng mở khi cần */}
            <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-2">
              <button
                type="button"
                onClick={() => setAudioPanelOpen((v) => !v)}
                aria-expanded={audioPanelOpen}
                className="w-full flex items-center justify-between text-[11.5px] font-extrabold uppercase text-[#6E582C] cursor-pointer"
              >
                <span>3a. Audio · Volume {selectedClipProps.volumeDb} dB</span>
                <ChevronDown className={`size-3.5 transition-transform ${audioPanelOpen ? 'rotate-180' : ''}`} />
              </button>
              {audioPanelOpen && (
              <div className="grid grid-cols-2 gap-2">
                <TactileFormField label="Volume (LUFS / dB)">
                  <TactileInput
                    type="number"
                    value={String(selectedClipProps.volumeDb)}
                    onChange={(e) => updateSelectedClipProp('volumeDb', Number(e.target.value))}
                  />
                </TactileFormField>
                <TactileFormField label="Fade In/Out (s)">
                  <TactileInput
                    type="number"
                    step="0.1"
                    value={String(selectedClipProps.fadeInSec)}
                    onChange={(e) => updateSelectedClipProp('fadeInSec', Number(e.target.value))}
                  />
                </TactileFormField>
              </div>
              )}
            </div>

            {/* 3b. Subtitle — panel riêng mở khi cần */}
            <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-2">
              <button
                type="button"
                onClick={() => setSubtitlePanelOpen((v) => !v)}
                aria-expanded={subtitlePanelOpen}
                className="w-full flex items-center justify-between text-[11.5px] font-extrabold uppercase text-[#6E582C] cursor-pointer"
              >
                <span>3b. Subtitle overlay</span>
                <ChevronDown className={`size-3.5 transition-transform ${subtitlePanelOpen ? 'rotate-180' : ''}`} />
              </button>
              {subtitlePanelOpen && (
              <TactileFormField label="Nội dung Phụ đề / Chữ Overlay (Hiển thị trên Canvas)">
                <TactileInput
                  data-testid="sub-text"
                  value={selectedClipProps.subtitleText}
                  onChange={(e) => updateSelectedClipProp('subtitleText', e.target.value)}
                />
              </TactileFormField>
              )}
            </div>

            {/* 4. Expected Revision Guard — giữ nguyên logic */}
            <div className="rounded-xl bg-[#EEF7F1] border border-[#8EC9A3] p-2.5 flex items-center justify-between gap-2 text-[11.5px]">
              <div className="flex items-center gap-1.5 text-[#185C37]">
                <Lock className="size-3.5 shrink-0" />
                <span>
                  <strong>Expected Revision Guard:</strong> <code className="font-mono">{currentProject.revision}</code>
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#164228]">
                {currentProject.fingerprint.slice(0, 16)}…
              </span>
            </div>
            </>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DED6C6]">
            <TactileButton
              variant="tactile-pill"
              size="xs"
              icon={selectedClipProps.locked ? <Unlock className="size-3.5" /> : <Lock className="size-3.5" />}
              onClick={() => updateSelectedClipProp('locked', !selectedClipProps.locked)}
            >
              {selectedClipProps.locked ? 'Mở khóa Clip' : 'Khóa Clip'}
            </TactileButton>
            <TactileButton
              variant="warm-bronze"
              size="sm"
              data-testid="sub-save"
              loading={saving}
              disabled={saving || saveState === 'Saved'}
              onClick={handleSaveCommit}
              title="Lưu với Expected Revision Guard (fingerprint compare)"
            >
              {saving ? 'Đang lưu…' : `Lưu thuộc tính Clip (${currentProject.revision})`}
            </TactileButton>
          </div>
        </div>
      </div>

      {/* ====================================================================
          ZONE 5: BOTTOM MULTI-TRACK TIMELINE (5 Tracks: V1, O1, S1, A1, A2)
          ==================================================================== */}
      <div
        data-testid="timeline"
        ref={timelineRef}
        className="ds-tactile-card p-3.5 bg-[#FEFDFA] space-y-2.5"
      >
        {/* Timeline Header Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#DED6C6]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-[#1D1C27] text-[#FEFDFA] font-mono text-[11px] font-extrabold">
              5-TRACK TIMELINE
            </span>
            <span className="text-[12.5px] font-extrabold text-[#1D1C27]">
              Đang chọn: <code className="font-mono text-[#6E582C]">{selectedClip.id}</code> ({selectedClipProps.label})
            </span>
            <TactileMetaChip label="Playhead" value={`00:${playheadSec.toFixed(1).padStart(4, '0')}s`} highlight />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <TactileButton
              variant="tactile-pill"
              size="xs"
              icon={<Scissors className="size-3.5" />}
              onClick={handleSplitSelectedClip}
            >
              Split Clip tại Playhead
            </TactileButton>
            <TactileButton
              variant="tactile-pill"
              size="xs"
              icon={<ZoomOut className="size-3.5" />}
              onClick={() => setZoomLevel((z) => Math.max(75, z - 25))}
            >
              Zoom -
            </TactileButton>
            <span className="font-mono text-[11.5px] font-bold text-[#4E4A40] px-1.5">
              {zoomLevel}%
            </span>
            <TactileButton
              variant="tactile-pill"
              size="xs"
              icon={<ZoomIn className="size-3.5" />}
              onClick={() => setZoomLevel((z) => Math.min(175, z + 25))}
            >
              Zoom +
            </TactileButton>
          </div>
        </div>

        {/* Time Ruler (00:00 -> 00:45) with interactive click-to-seek */}
        <div className="grid grid-cols-12 gap-2 items-center">
          <div className="col-span-3 sm:col-span-2 text-[11px] font-mono font-bold text-[#7C7465]">
            TIME RULER (45s)
          </div>
          <div
            onClick={handleTimelineRulerClick}
            className="col-span-9 sm:col-span-10 h-7 rounded-lg bg-[#EAE1CE] border border-[#CFC4B0] relative cursor-pointer flex items-center justify-between px-3 font-mono text-[11px] font-bold text-[#4E4A40]"
            title="Click vào thước thời gian để dời kim Playhead"
          >
            {['00:00', '00:09', '00:18', '00:27', '00:36', '00:45'].map((t) => (
              <span key={t}>{t}</span>
            ))}
            {/* Playhead Indicator Pin */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-[#8A1C1C] pointer-events-none"
              style={{ left: `${Math.min(99, (playheadSec / 45) * 100)}%` }}
            >
              <span className="absolute -top-1 -left-1.5 w-3.5 h-3.5 rounded-full bg-[#8A1C1C] border border-white" />
            </div>
          </div>
        </div>

        {/* 5 Distinct Tracks: V1, O1, S1, A1, A2 */}
        <div className="space-y-1.5">
          {TRACK_ROWS.map((row) => {
            const rowClips = allClips.filter((c) => c.track === row.id);
            const isTrackLocked = Boolean(lockedTracks[row.id]);
            return (
              <div
                key={row.id}
                data-testid={`track-${row.id}`}
                className="grid grid-cols-12 gap-2 items-center"
              >
                {/* Track Header */}
                <div className="col-span-3 sm:col-span-2 rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] px-2.5 py-2 flex items-center justify-between gap-1">
                  <span className="text-[11.5px] font-extrabold text-[#1D1C27] truncate">
                    {row.label}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setLockedTracks((prev) => ({ ...prev, [row.id]: !prev[row.id] }))
                    }
                    title={isTrackLocked ? 'Mở khóa Track' : 'Khóa Track'}
                    className={`p-1 rounded cursor-pointer ${
                      isTrackLocked ? 'bg-[#6E582C] text-[#FEFDFA]' : 'text-[#7C7465] hover:bg-[#E8DFCE]'
                    }`}
                  >
                    {isTrackLocked ? <Lock className="size-3" /> : <Unlock className="size-3" />}
                  </button>
                </div>

                {/* Track Lane with Clips */}
                <div className="col-span-9 sm:col-span-10 min-h-[44px] rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-1.5 flex flex-wrap items-center gap-1.5 relative">
                  {rowClips.map((clip) => {
                    const isSelected = clip.id === selectedClip.id;
                    const ov = clipOverrides[clip.id] ?? {};
                    const start = ov.startSec ?? clip.startSec;
                    const dur = ov.durationSec ?? clip.durationSec;
                    const lbl = ov.label ?? clip.label;
                    return (
                      <button
                        key={clip.id}
                        type="button"
                        data-testid={`clip-${clip.id}`}
                        onClick={() => {
                          if (isTrackLocked) {
                            setEditorMsg(`Track ${row.code} đang khóa — mở khóa track để chỉnh clip.`);
                            return;
                          }
                          setSelectedClipId(clip.id);
                          setPlayheadSec(start);
                          setEditorMsg(`Đã chọn Clip "${lbl}" (${clip.id}) · Giữ trạng thái khi chuyển qua /library.`);
                        }}
                        style={{
                          backgroundColor: clip.color,
                          flexGrow: Math.max(1, Math.round(dur / 4)),
                        }}
                        className={`rounded-lg px-2.5 py-1.5 text-left transition-all cursor-pointer flex items-center justify-between gap-2 border-[2px] ${
                          isSelected
                            ? 'border-[#1D1C27] shadow-[0_2.5px_0_#1D1C27] -translate-y-0.5'
                            : 'border-[#CFC4B0] hover:border-[#6E582C]'
                        }`}
                      >
                        <span className="text-[11.5px] font-extrabold text-[#1D1C27] truncate">
                          {lbl}
                        </span>
                        <span className="font-mono text-[10.5px] font-bold text-[#4E4A40] shrink-0">
                          {start}s–{start + dur}s
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
