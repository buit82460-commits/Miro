"use client";

import React, { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCode2,
  Globe,
  Hand,
  Laptop,
  Lock,
  Play,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Video,
} from 'lucide-react';
import { toast } from 'sonner';
import { DesktopService } from '@/lib/services/desktop.service';

// Lỗi BE nguyên văn: giữ status HTTP (409/503...) + message từ MiroApiError.
function desktopBeError(e: unknown): string {
  if (e && typeof e === 'object') {
    const err = e as { status?: number; message?: string; body?: { detail?: unknown } };
    const detail = err.body?.detail;
    const msg =
      typeof detail === 'string' ? detail : (err.message ?? (detail ? JSON.stringify(detail) : ''));
    if (msg) return err.status ? `BE ${err.status}: ${msg}` : msg;
  }
  return String(e);
}
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import {
  TactileButton,
  TactileInput,
  TactileMetaChip,
  TactilePageHeader,
  TactileSemanticBadge,
} from '@/features/design-system/components/TactileCommonComponents';

export interface BrowserPageProps {
  initialMode?: 'browser' | 'desktop';
  initialProfileId?: string;
  initialResourceId?: string;
}

export function BrowserPage({
  initialMode = 'browser',
  initialProfileId,
  initialResourceId,
}: BrowserPageProps) {
  const navigate = useNavigate();
  const {
    browserProfiles,
    desktopWindows,
    demonstrations,
    ownershipStatus,
    requestHumanTakeover,
    acknowledgeAndReturnToAgent,
    setEvidenceInspectorOpen,
    promoteCandidateWorkflow,
  } = useMiroScenario();

  const [mode, setMode] = useState<'browser' | 'desktop'>(initialMode);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    initialProfileId && browserProfiles.some((p) => p.id === initialProfileId)
      ? initialProfileId
      : browserProfiles[0]?.id ?? 'profile-20'
  );
  const [selectedWindowId, setSelectedWindowId] = useState<string>(
    initialResourceId && desktopWindows.some((w) => w.id === initialResourceId)
      ? initialResourceId
      : desktopWindows[0]?.id ?? 'win-capcut'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [epistemicFilter, setEpistemicFilter] = useState<'all' | 'observed' | 'derived' | 'unknown'>('all');
  const [eyeScanning, setEyeScanning] = useState(false);
  // READ-ONLY: giá trị khởi tạo là nhãn scenario demo, KHÔNG phải receipt gateway thật.
  // Mọi nút "quét" chỉ giải thích giới hạn read-only, không tạo receipt ĐẠT giả.
  const [lastToolAction, setLastToolAction] = useState<string>(
    'READ-ONLY · dữ liệu scenario demo (tab-13031 · TikTok Search KANS 377) — chưa có phiên gateway BE thật, chưa xác minh.'
  );
  const [demoCapturing, setDemoCapturing] = useState(false);
  const [demoParamTag, setDemoParamTag] = useState('#377901');
  const [demoResolution, setDemoResolution] = useState('1080x1920 (9:16)');
  // Desktop BE thật (DesktopService init/act/transfer qua BFF /api/desktop/*)
  const [desktopJobId, setDesktopJobId] = useState('');
  const [desktopWorker, setDesktopWorker] = useState('');
  const [desktopWorkerEpoch, setDesktopWorkerEpoch] = useState('1');
  const [desktopDoc, setDesktopDoc] = useState('');
  const [desktopAction, setDesktopAction] = useState('');
  const [desktopText, setDesktopText] = useState('');
  const [desktopNewHolder, setDesktopNewHolder] = useState('');
  const [desktopResult, setDesktopResult] = useState<string>('');

  const runDesktopCall = async (label: string, call: () => Promise<unknown>) => {
    setDesktopResult(`${label}: đang gọi BE…`);
    try {
      const data = await call();
      setDesktopResult(`${label} BE: ${JSON.stringify(data)}`);
    } catch (e) {
      setDesktopResult(`${label} thất bại: ${desktopBeError(e)}`);
    }
  };

  const activeProfile = useMemo(
    () => browserProfiles.find((p) => p.id === selectedProfileId) ?? browserProfiles[0],
    [browserProfiles, selectedProfileId]
  );

  const activeWindow = useMemo(
    () => desktopWindows.find((w) => w.id === selectedWindowId) ?? desktopWindows[0],
    [desktopWindows, selectedWindowId]
  );

  const filteredTabs = useMemo(() => {
    const list = activeProfile?.tabs ?? [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.platform.toLowerCase().includes(q) ||
        t.url.toLowerCase().includes(q) ||
        t.actorAccount.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
    );
  }, [activeProfile, searchQuery]);

  // READ-ONLY: không chạy eye-collect trên profile thật khi chưa được quyền.
  // Nút quét chỉ giải thích giới hạn (fail-closed), không tạo receipt ĐẠT giả,
  // không live WRITE/publish, không điều khiển Chrome của user.
  const runManualEyeTool = (label: string) => {
    setEyeScanning(true);
    setTimeout(() => {
      setEyeScanning(false);
      setLastToolAction(
        `${label} · READ-ONLY: scenario demo, chưa có phiên gateway BE thật (127.0.0.1:18767) — chưa xác minh, không tạo receipt. ` +
        `Muốn eye-collect thật: cấp quyền rõ ràng rồi chạy qua miro/browser/gateway.py :: read_via_eye.`
      );
      toast.info('Chế độ READ-ONLY: chưa chạy eye-collect trên profile thật (cần quyền). Dữ liệu hiển thị là scenario demo.');
    }, 350);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1440px] mx-auto">
      <ProjectContextBar />

      <FourDimStateBar
        screenTitle={
          mode === 'browser'
            ? 'Group I — Browser Workspace & REA-MẮT Gateway'
            : 'Group J — Desktop Control & Demonstration Capture (C05)'
        }
        maturity="Prototype Interactive"
        track="Track A"
      />

      <p className="rounded-[12px] bg-[#FDF6E3] border border-[#C9A227] px-3 py-2 text-[12px] font-semibold text-[#6E582C]">
        Giới hạn BE: routers/desktop.py chỉ có POST /desktop/init|act|transfer (Notepad pilot), chưa có endpoint liệt kê browser profile/window — danh sách profile/cửa sổ bên dưới vẫn là scenario demo, không bịa API. Chỉ gỡ scenario khi BE có endpoint list thật.
      </p>

      <TactilePageHeader
        topic={mode === 'browser' ? 'browser' : 'desktop'}
        moduleColor="blue"
        title={
          mode === 'browser'
            ? 'Trình duyệt & Cổng quan sát REA-MẮT.'
            : 'Điều khiển Desktop & Ghi thao tác mẫu C05.'
        }
        subtitle={
          mode === 'browser'
            ? 'LUẬT CỨNG REA-MẮT: Mọi thao tác trình duyệt đi qua Browser Gateway (miro/browser/gateway.py) · 127.0.0.1:18767 · Cấm bypass DOM trực tiếp.'
            : 'Quản lý cửa sổ ứng dụng Win32 có khóa phiên (HWND Lease + Execution Epoch) và trích xuất thao tác mẫu của người dùng thành Candidate Workflow.'
        }
        pills={[
          {
            id: 'browser',
            label: 'Group I: Browser Workspace (/browser)',
            icon: <Globe className="size-3.5" />,
            active: mode === 'browser',
            onClick: () => {
              setMode('browser');
              navigate('/browser');
            },
          },
          {
            id: 'desktop',
            label: 'Group J: Desktop & Demo Capture C05 (/desktop)',
            icon: <Laptop className="size-3.5" />,
            active: mode === 'desktop',
            onClick: () => {
              setMode('desktop');
              navigate('/desktop');
            },
          },
        ]}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <TactileButton
              variant="tactile-pill"
              size="sm"
              icon={<Eye className="size-4" />}
              onClick={() => setEvidenceInspectorOpen(true)}
            >
              Thanh tra REA-MẮT
            </TactileButton>
            {ownershipStatus === 'human_owns_resource' ? (
              <TactileButton
                variant="primary-ink"
                size="sm"
                icon={<Hand className="size-4" />}
                onClick={acknowledgeAndReturnToAgent}
              >
                Trả Lease cho Agent
              </TactileButton>
            ) : (
              <TactileButton
                variant="warm-bronze"
                size="sm"
                icon={<Hand className="size-4" />}
                onClick={requestHumanTakeover}
              >
                Người dùng Tiếp quản (Takeover)
              </TactileButton>
            )}
          </div>
        }
      />

      {mode === 'browser' ? (
        <div className="space-y-5">
          {/* Gateway Contract & Profiles Selector Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="ds-tactile-card p-4 bg-[#FEFDFA] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-extrabold uppercase tracking-wider text-[#1B3F60]">
                  Browser Gateway Contract
                </span>
                <TactileSemanticBadge tone="neutral">127.0.0.1:18767 · CHƯA XÁC MINH (scenario demo)</TactileSemanticBadge>
              </div>
              <p className="text-[13.5px] font-extrabold text-[#1D1C27]">
                miro/browser/gateway.py · Fail-Closed Enforcement
              </p>
              <p className="text-[12.5px] text-[#4E4A40] leading-snug">
                READ qua <code>read_via_eye</code> (Eye Collectors trong <code>miro/eye/</code>), WRITE qua{' '}
                <code>write_via_adapter</code> + Approval Fingerprint. Gọi trực tiếp snapshot/click ngoài Gateway bị từ chối (<code>BYPASS_DENIED</code>).
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <TactileMetaChip label="Rule" value="1 Tab / Platform" highlight />
                <TactileMetaChip label="Owner" value="1 Lease Owner / Thời điểm" />
                <TactileMetaChip label="CI Guard" value="test_no_direct_browser.py PASS" />
              </div>
            </div>

            {browserProfiles.map((prof) => {
              const isSelected = prof.id === activeProfile?.id;
              return (
                <div
                  key={prof.id}
                  onClick={() => {
                    setSelectedProfileId(prof.id);
                    navigate(`/browser/${prof.id}`);
                  }}
                  className={`rounded-[18px] p-4 border-[1.5px] transition-all cursor-pointer space-y-2.5 ${
                    isSelected
                      ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_3px_0_#6E582C]'
                      : 'bg-[#FEFDFA] border-[#CFC4B0] hover:bg-[#FAF5EC]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono font-bold text-[#6E582C]">
                        {prof.chromeDir}
                      </span>
                      <h3 className="text-[15.5px] font-extrabold text-[#1D1C27]">{prof.name}</h3>
                    </div>
                    <TactileSemanticBadge
                      tone={
                        prof.status.includes('Connected')
                          ? 'success'
                          : prof.status === 'Human Takeover'
                          ? 'warning'
                          : 'neutral'
                      }
                    >
                      {prof.status}
                    </TactileSemanticBadge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[12px]">
                    <div className="rounded-lg bg-[#FEFDFA]/90 border border-[#DED6C6] px-2.5 py-1.5">
                      <span className="text-[#7C7465] block">Bridge Port</span>
                      <strong className="font-mono text-[#1D1C27]">127.0.0.1:{prof.bridgePort}</strong>
                    </div>
                    <div className="rounded-lg bg-[#FEFDFA]/90 border border-[#DED6C6] px-2.5 py-1.5">
                      <span className="text-[#7C7465] block">Lease Owner</span>
                      <strong className="text-[#185C37] truncate block">{prof.leaseOwner}</strong>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[12px] pt-0.5">
                    <span className="font-bold text-[#4E4A40]">
                      {prof.tabs.length} Tabs quản lý · {prof.eyeRecords.length} Eye Records tươi
                    </span>
                    <span className="font-extrabold text-[#6E582C]">
                      {isSelected ? 'Đang chọn ✓' : 'Xem Profile →'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Profile Tabs Table */}
          <div className="ds-tactile-card p-5 bg-[#FEFDFA] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-extrabold text-[#1D1C27]">
                  Bảng Tabs của {activeProfile?.name}.
                </h2>
                <p className="text-[12.5px] text-[#4E4A40]">
                  Mỗi nền tảng duy trì đúng 1 tab đang mở để tái sử dụng, kèm xác minh{' '}
                  <code>verify_actor</code> chống đăng nhầm tài khoản.
                </p>
              </div>
              <div className="w-full sm:w-[320px]">
                <TactileInput
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  clearable
                  onClear={() => setSearchQuery('')}
                  icon={<Search className="size-4" />}
                  placeholder="Tìm theo Tab ID, Platform, Actor (@kemkhongta)..."
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-[14px] border-[1.5px] border-[#CFC4B0]">
              <table className="w-full border-collapse text-left min-w-[860px]">
                <thead className="bg-[#EAE1CE] border-b-[1.5px] border-[#CFC4B0] text-[12px] font-extrabold text-[#1D1C27]">
                  <tr>
                    <th className="px-3.5 py-2.5 text-center w-12">STT</th>
                    <th className="px-3.5 py-2.5">Tab ID</th>
                    <th className="px-3.5 py-2.5">Platform</th>
                    <th className="px-3.5 py-2.5">Tiêu đề & URL</th>
                    <th className="px-3.5 py-2.5">Actor Account (verify_actor)</th>
                    <th className="px-3.5 py-2.5">Lease Owner</th>
                    <th className="px-3.5 py-2.5">Lần quét REA-MẮT</th>
                    <th className="px-3.5 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DED6C6] text-[13px] bg-[#FEFDFA]">
                  {filteredTabs.map((tab, idx) => (
                    <tr key={tab.id} className="hover:bg-[#FAF5EC]/80 transition-colors">
                      <td className="px-3.5 py-3 text-center font-mono font-bold text-[#7C7465]">
                        {idx + 1}
                      </td>
                      <td className="px-3.5 py-3 font-mono font-extrabold text-[#1D1C27]">
                        {tab.id}
                      </td>
                      <td className="px-3.5 py-3">
                        <TactileMetaChip value={tab.platform} highlight />
                      </td>
                      <td className="px-3.5 py-3 max-w-[300px]">
                        <p className="font-bold text-[#1D1C27] truncate">{tab.title}</p>
                        <p className="text-[11.5px] font-mono text-[#7C7465] truncate">{tab.url}</p>
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-bold text-[#1D1C27]">{tab.actorAccount}</span>
                          <TactileSemanticBadge tone={tab.actorVerified ? 'success' : 'warning'}>
                            {tab.actorVerified ? 'verify_actor: Verified' : 'Unverified'}
                          </TactileSemanticBadge>
                        </div>
                      </td>
                      <td className="px-3.5 py-3 text-[12px] font-mono text-[#4E4A40]">
                        {activeProfile?.leaseOwner}
                      </td>
                      <td className="px-3.5 py-3 text-[12px] text-[#4E4A40]">
                        {tab.lastEyeScan}
                      </td>
                       <td className="px-3.5 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            icon={<Eye className="size-3.5" />}
                            onClick={() =>
                              navigate(`/publishing?tab=reconcile`)
                            }
                          >
                            Đối soát UNKNOWN
                          </TactileButton>
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            loading={eyeScanning}
                            icon={<Eye className="size-3.5" />}
                            onClick={() => runManualEyeTool(`Read Tab ${tab.id} (${tab.platform})`)}
                          >
                            Quét Eye (read-only · cần quyền)
                          </TactileButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Observation Inspector (REA-MẮT Eye Collector) & Manual Browser Tools */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 8 cols: Eye Records & Epistemic Separation */}
            <div className="lg:col-span-8 ds-tactile-card p-5 bg-[#FEFDFA] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                    Observation Inspector (REA-MẮT Eye Collector).
                  </h3>
                  <p className="text-[12.5px] text-[#4E4A40]">
                    Cấu trúc chuẩn <code>{'{author, tag, url, post_id, has_video, text}'}</code> từ{' '}
                    <code>miro/eye/</code> — Phân tách rõ Observed vs Derived vs Residual Unknown.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'Tất cả tầng nhận thức' },
                      { id: 'observed', label: '1. Observed (Mắt thấy)' },
                      { id: 'derived', label: '2. Derived (Suy luận)' },
                      { id: 'unknown', label: '3. Residual Unknown' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setEpistemicFilter(f.id)}
                      className={`px-2.5 py-1 rounded-full text-[11.5px] font-bold border cursor-pointer ${
                        epistemicFilter === f.id
                          ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27]'
                          : 'bg-[#FAF5EC] text-[#4E4A40] border-[#CFC4B0]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Eye Records List */}
              {(epistemicFilter === 'all' || epistemicFilter === 'observed') && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-extrabold uppercase tracking-wider text-[#185C37]">
                      [OBSERVED] Eye Records trực tiếp từ DOM & Network ({activeProfile?.eyeRecords.length ?? 0} bản ghi)
                    </span>
                    <TactileMetaChip label="Collector" value="miro/eye/collectors.py" />
                  </div>
                  {(activeProfile?.eyeRecords ?? []).length === 0 ? (
                    <div className="rounded-[14px] bg-[#FAF5EC] border border-[#DED6C6] p-4 text-[13px] text-[#4E4A40]">
                      Profile này đang ở chế độ Standby, chưa có phiên quét Eye Record mới trong hôm nay.
                    </div>
                  ) : (
                    activeProfile?.eyeRecords.map((rec) => (
                      <div
                        key={rec.id}
                        className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-3.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-extrabold text-[13.5px] text-[#1D1C27]">
                              {rec.author}
                            </span>
                            <TactileMetaChip label="tag 6 số" value={`#${rec.tag}`} highlight />
                            <TactileMetaChip label="post_id" value={rec.post_id} />
                            <TactileSemanticBadge tone={rec.has_video ? 'info' : 'neutral'}>
                              {rec.has_video ? 'has_video: true' : 'has_video: false'}
                            </TactileSemanticBadge>
                          </div>
                          <span className="text-[11.5px] font-mono text-[#7C7465]">
                            {rec.tabId} · {rec.capturedAt}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#1D1C27] font-medium">{rec.text}</p>
                        <p className="text-[11.5px] font-mono text-[#4E4A40] truncate">URL: {rec.url}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Derived vs Residual Unknown Epistemic Split */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {(epistemicFilter === 'all' || epistemicFilter === 'derived') && (
                  <div className="rounded-[14px] bg-[#E4EFFA]/65 border border-[#90B8DF] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-extrabold uppercase text-[#1E4E79]">
                        2. DERIVED (Suy luận có căn cứ)
                      </span>
                      <TactileSemanticBadge tone="info">Epistemic E02</TactileSemanticBadge>
                    </div>
                    <p className="text-[12.5px] text-[#1D1C27] leading-snug">
                      • Tài khoản <code>@kemkhongta</code> trên tab-13030 và <code>@haodaojrk5</code> trên tab-13029 khớp 100% với manifest chiến dịch KANS 377.
                    </p>
                    <p className="text-[12.5px] text-[#1D1C27] leading-snug">
                      • Tỷ lệ video KOL có gắn cấu trúc 3 hoạt chất (377 + Niacinamide + Tranexamic Acid) trong 3 giây đầu đạt 11/15 mẫu.
                    </p>
                  </div>
                )}

                {(epistemicFilter === 'all' || epistemicFilter === 'unknown') && (
                  <div className="rounded-[14px] bg-[#EFECE6] border border-[#B8AFA0] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-extrabold uppercase text-[#5C5549]">
                        3. RESIDUAL UNKNOWN (Chưa xác minh)
                      </span>
                      <TactileSemanticBadge tone="unknown">Fail-Closed</TactileSemanticBadge>
                    </div>
                    <p className="text-[12.5px] text-[#1D1C27] leading-snug">
                      • Bài đăng <code>pub-kans-threads-01</code> (tag <code>#377901</code>) bị rớt mạng ở giây thứ 4 sau submit: giữ nguyên trạng thái <strong>UNKNOWN</strong> chờ chạy <code>read_via_eye</code> đối soát, tuyệt đối cấm replay.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right 4 cols: Manual Browser Tools (Read-Only Gateway Invocations) */}
            <div className="lg:col-span-4 ds-tactile-card p-5 bg-[#FEFDFA] space-y-4">
              <div>
                <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                  Manual Browser Tools (Read-Only).
                </h3>
                <p className="text-[12.5px] text-[#4E4A40]">
                  Công cụ kiểm tra nhanh — READ-ONLY scenario demo. Không gọi gateway thật khi chưa được quyền,
                  không tự bấm nút Post, không tạo tab thứ 2.
                </p>
              </div>

              <div className="space-y-2.5">
                <TactileButton
                  variant="tactile-pill"
                  size="md"
                  className="w-full justify-between"
                  loading={eyeScanning}
                  icon={<Eye className="size-4 text-[#1B3F60]" />}
                  onClick={() => runManualEyeTool('Read Current Page via Eye (read_via_eye)')}
                >
                  <span>1. Read Current Page via Eye</span>
                </TactileButton>

                <TactileButton
                  variant="tactile-pill"
                  size="md"
                  className="w-full justify-between"
                  loading={eyeScanning}
                  icon={<ShieldCheck className="size-4 text-[#185C37]" />}
                  onClick={() => runManualEyeTool('Verify Actor Identity (verify_actor)')}
                >
                  <span>2. Verify Actor Identity (@kemkhongta)</span>
                </TactileButton>

                <TactileButton
                  variant="tactile-pill"
                  size="md"
                  className="w-full justify-between"
                  loading={eyeScanning}
                  icon={<Video className="size-4 text-[#6E582C]" />}
                  onClick={() => runManualEyeTool('Read Video Feed & Tag 6 Số (#377901)')}
                >
                  <span>3. Read Video Feed (KANS 377)</span>
                </TactileButton>
              </div>

              <div className="rounded-[14px] bg-[#1D1C27] text-[#F1ECE0] p-3.5 space-y-1.5 font-mono text-[11.5px]">
                <div className="flex items-center justify-between text-[#E8DBBE]">
                  <span className="font-bold">GATEWAY AUDIT RECEIPT</span>
                  <span>PORT 18767</span>
                </div>
                <p className="leading-relaxed text-[#CBE3D3]">{lastToolAction}</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ============================================================================
           GROUP J: DESKTOP WORKSPACE & DEMONSTRATION CAPTURE (C05 / J12)
           ============================================================================ */
        <div className="space-y-5">
          {/* Desktop Windows Table */}
          <div className="ds-tactile-card p-5 bg-[#FEFDFA] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-extrabold text-[#1D1C27]">
                  Danh sách Cửa sổ Ứng dụng Desktop (Win32 Lease & Epoch).
                </h2>
                <p className="text-[12.5px] text-[#4E4A40]">
                  Mỗi cửa sổ được định danh bằng <code>HWND</code> và gắn với <code>Execution Epoch</code> để ngăn chặn thao tác nhầm cửa sổ khi người dùng chuyển focus.
                </p>
              </div>
              <TactileMetaChip label="Desktop Adapter" value="miro/desktop/window_lease.py" highlight />
            </div>

            <div className="overflow-x-auto rounded-[14px] border-[1.5px] border-[#CFC4B0]">
              <table className="w-full border-collapse text-left min-w-[860px]">
                <thead className="bg-[#EAE1CE] border-b-[1.5px] border-[#CFC4B0] text-[12px] font-extrabold text-[#1D1C27]">
                  <tr>
                    <th className="px-3.5 py-2.5 text-center w-12">STT</th>
                    <th className="px-3.5 py-2.5">Cửa sổ Ứng dụng (App Title)</th>
                    <th className="px-3.5 py-2.5">HWND & Process</th>
                    <th className="px-3.5 py-2.5">Execution Epoch</th>
                    <th className="px-3.5 py-2.5">Ownership State</th>
                    <th className="px-3.5 py-2.5">Trạng thái Lease</th>
                    <th className="px-3.5 py-2.5">Biên nhận gần nhất (Receipts)</th>
                    <th className="px-3.5 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DED6C6] text-[13px] bg-[#FEFDFA]">
                  {desktopWindows.map((win, idx) => {
                    const isSelected = win.id === activeWindow?.id;
                    return (
                      <tr
                        key={win.id}
                        onClick={() => {
                          setSelectedWindowId(win.id);
                          navigate(`/desktop/${win.id}`);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#EFE5D0]/70' : 'hover:bg-[#FAF5EC]'
                        }`}
                      >
                        <td className="px-3.5 py-3 text-center font-mono font-bold text-[#7C7465]">
                          {idx + 1}
                        </td>
                        <td className="px-3.5 py-3 font-extrabold text-[#1D1C27]">{win.appTitle}</td>
                        <td className="px-3.5 py-3 font-mono text-[12px] text-[#4E4A40]">
                          <span className="font-bold text-[#1D1C27]">{win.hwnd}</span> · {win.processName}
                        </td>
                        <td className="px-3.5 py-3">
                          <TactileMetaChip value={win.executionEpoch} />
                        </td>
                        <td className="px-3.5 py-3">
                          <TactileSemanticBadge
                            tone={
                              win.ownershipState === 'human_owns_resource'
                                ? 'warning'
                                : win.ownershipState === 'ownership_acknowledged'
                                ? 'success'
                                : 'info'
                            }
                          >
                            {win.ownershipState}
                          </TactileSemanticBadge>
                        </td>
                        <td className="px-3.5 py-3">
                          <TactileSemanticBadge
                            tone={
                              win.status === 'Active Lease'
                                ? 'success'
                                : win.status === 'Human Override'
                                ? 'warning'
                                : 'neutral'
                            }
                          >
                            {win.status}
                          </TactileSemanticBadge>
                        </td>
                        <td className="px-3.5 py-3 text-[12px] text-[#4E4A40] max-w-[260px]">
                          {win.lastReceipt}
                        </td>
                        <td className="px-3.5 py-3 text-right">
                          <TactileButton
                            variant={isSelected ? 'primary-ink' : 'tactile-pill'}
                            size="xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedWindowId(win.id);
                              navigate(`/desktop/${win.id}`);
                            }}
                          >
                            {isSelected ? 'Đang chọn ✓' : 'Chi tiết'}
                          </TactileButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Desktop BE thật: Init / Act / Transfer qua DesktopService (BFF /api/desktop/*) */}
          <div className="ds-tactile-card p-5 bg-[#FEFDFA] space-y-3">
            <h2 className="text-[18px] font-extrabold text-[#1D1C27]">
              Điều khiển Desktop BE thật (init / act / transfer).
            </h2>
            <p className="text-[12.5px] text-[#4E4A40]">
              Gọi trực tiếp <code>DesktopService</code>; kết quả/lỗi BE hiện nguyên văn kể cả 409/503 (fail-closed, không giả thành công).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <TactileInput value={desktopJobId} onChange={(e) => setDesktopJobId(e.target.value)} placeholder="job_id" />
              <TactileInput value={desktopWorker} onChange={(e) => setDesktopWorker(e.target.value)} placeholder="worker (holder khi Init)" />
              <TactileInput value={desktopWorkerEpoch} onChange={(e) => setDesktopWorkerEpoch(e.target.value)} placeholder="worker_epoch" inputMode="numeric" />
              <TactileInput value={desktopDoc} onChange={(e) => setDesktopDoc(e.target.value)} placeholder="doc" />
              <TactileInput value={desktopAction} onChange={(e) => setDesktopAction(e.target.value)} placeholder="action" />
              <TactileInput value={desktopText} onChange={(e) => setDesktopText(e.target.value)} placeholder="text" />
              <TactileInput value={desktopNewHolder} onChange={(e) => setDesktopNewHolder(e.target.value)} placeholder="new_holder" />
            </div>
            <div className="flex flex-wrap gap-2">
              <TactileButton
                variant="primary-ink"
                size="sm"
                onClick={() =>
                  void runDesktopCall('Init', () =>
                    DesktopService.init({
                      job_id: desktopJobId.trim(),
                      holder: desktopWorker.trim() || undefined,
                    }),
                  )
                }
              >
                Init
              </TactileButton>
              <TactileButton
                variant="tactile-pill"
                size="sm"
                onClick={() =>
                  void runDesktopCall('Act', () =>
                    DesktopService.act({
                      job_id: desktopJobId.trim(),
                      worker: desktopWorker.trim(),
                      worker_epoch: Number(desktopWorkerEpoch) || undefined,
                      doc: desktopDoc.trim(),
                      action: desktopAction.trim() || undefined,
                      text: desktopText || undefined,
                    }),
                  )
                }
              >
                Act
              </TactileButton>
              <TactileButton
                variant="warm-bronze"
                size="sm"
                onClick={() =>
                  void runDesktopCall('Transfer', () =>
                    DesktopService.transfer({
                      job_id: desktopJobId.trim(),
                      new_holder: desktopNewHolder.trim(),
                    }),
                  )
                }
              >
                Transfer
              </TactileButton>
            </div>
            {desktopResult && (
              <p className="rounded-[14px] bg-[#1D1C27] text-[#F1ECE0] p-3.5 font-mono text-[11.5px] break-words">
                {desktopResult}
              </p>
            )}
          </div>

          {/* Demonstration Capture & Review Workspace (C05 / J12) */}
          <div className="ds-tactile-card p-5 bg-[#FEFDFA] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#F4D7C3] border border-[#DF9B6C] text-[11px] font-extrabold text-[#5A2B0E]">
                    COMPOSITE CAPABILITY C05 · JOURNEY J12
                  </span>
                  <TactileSemanticBadge tone="success">
                    Privacy Redaction: ON (Không thu mật khẩu / token)
                  </TactileSemanticBadge>
                </div>
                <h2 className="mt-1.5 text-[19px] font-extrabold text-[#1D1C27]">
                  Demonstration Capture & Review Workspace (Ghi thao tác mẫu → Candidate Workflow).
                </h2>
                <p className="text-[12.5px] text-[#4E4A40]">
                  Quan sát thao tác mẫu của người dùng trên <strong>Browser + CapCut Desktop</strong>, tự động ẩn vùng nhạy cảm, tham số hóa các bước và chuyển thành <code>Candidate Workflow</code>.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <TactileButton
                  variant={demoCapturing ? 'destructive' : 'tactile-pill'}
                  size="sm"
                  icon={<Camera className="size-4" />}
                  onClick={() => {
                    setDemoCapturing((prev) => !prev);
                    toast.info(
                      !demoCapturing
                        ? 'Đã bật chế độ ghi thao tác mẫu có bảo vệ Redaction.'
                        : 'Đã dừng phiên ghi thao tác mẫu và trích xuất 9 bước.'
                    );
                  }}
                >
                  {demoCapturing ? 'Dừng ghi mẫu (Đang thu...)' : 'Ghi phiên thao tác mẫu mới'}
                </TactileButton>
              </div>
            </div>

            {demonstrations.map((demo) => (
              <div
                key={demo.id}
                className="rounded-[18px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-[11.5px] font-mono font-bold text-[#6E582C]">
                      ID: {demo.id} · Nguồn: {demo.sourceEnv} · {demo.capturedAt}
                    </span>
                    <h3 className="text-[16px] font-extrabold text-[#1D1C27]">{demo.title}</h3>
                    <p className="text-[13px] text-[#4E4A40] mt-0.5">{demo.summary}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <TactileMetaChip label="Số bước" value={`${demo.stepCount} bước`} highlight />
                    <TactileMetaChip label="Độ tin cậy" value={demo.confidence} />
                  </div>
                </div>

                {/* Capture Scope & Privacy Redaction Guard */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-[12px] font-extrabold text-[#185C37]">
                      <EyeOff className="size-3.5" />
                      <span>Phạm vi Capture & Redaction</span>
                    </div>
                    <p className="text-[12px] text-[#4E4A40]">
                      Chỉ thu các cửa sổ trong whitelist (<code>Profile 20</code>, <code>CapCut.exe</code>). Tự động che ô <code>input[type=password]</code>, cookie header và token hệ thống.
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3 space-y-1.5">
                    <span className="text-[12px] font-extrabold text-[#1D1C27] block">
                      Tham số hóa Bước 1: Mã Tag Đối soát 6 Số
                    </span>
                    <TactileInput
                      value={demoParamTag}
                      onChange={(e) => setDemoParamTag(e.target.value)}
                      placeholder="VD: #377901"
                    />
                  </div>

                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3 space-y-1.5">
                    <span className="text-[12px] font-extrabold text-[#1D1C27] block">
                      Tham số hóa Bước 2: Cấu hình Xuất CapCut
                    </span>
                    <TactileInput
                      value={demoResolution}
                      onChange={(e) => setDemoResolution(e.target.value)}
                      placeholder="VD: 1080x1920 (9:16)"
                    />
                  </div>
                </div>

                {/* Extracted Candidate Workflow Actions */}
                <div className="pt-2 border-t border-[#DED6C6] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-[12.5px] text-[#4E4A40]">
                    Workflow trích xuất:{' '}
                    <strong className="font-mono text-[#1D1C27]">
                      {demo.extractedCandidateWorkflowId}
                    </strong>{' '}
                    (gồm <code>read_via_eye</code> đối soát tag <code>{demoParamTag}</code> + kiểm tra MP4{' '}
                    <code>{demoResolution}</code>).
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <TactileButton
                      variant="tactile-pill"
                      size="sm"
                      onClick={() => {
                        promoteCandidateWorkflow(demo.extractedCandidateWorkflowId);
                        toast.success(
                          `Đã phê duyệt ${demo.extractedCandidateWorkflowId} thành Validated Workflow.`
                        );
                      }}
                    >
                      Đánh dấu Validated
                    </TactileButton>
                    <TactileButton
                      variant="warm-bronze"
                      size="sm"
                      icon={<Sparkles className="size-4" />}
                      onClick={() => navigate(`/workflows/${demo.extractedCandidateWorkflowId}`)}
                    >
                      Chuyển thành Candidate Workflow (/workflows)
                    </TactileButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
