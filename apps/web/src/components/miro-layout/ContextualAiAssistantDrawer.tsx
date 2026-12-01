"use client";

import React, { useState } from 'react';
import { useLocation, useNavigate } from '@/lib/router-compat';
import { SendHorizontal, Sparkles, X } from 'lucide-react';
import { useMiroStore } from '../../stores/useMiroStore';
import {
  useMiroScenario,
  type ExecutionStrategyId,
} from '@/lib/scenario/kans377-scenario';
import {
  TactileButton,
  TactileMetaChip,
  TactileSemanticBadge,
} from '@/features/design-system/components/TactileCommonComponents';

export function ContextualAiAssistantDrawer() {
  const navigate = useNavigate();
  const location = useLocation();
  const open = useMiroStore((s) => s.aiAssistantOpen);
  const setOpen = useMiroStore((s) => s.setAiAssistantOpen);

  const {
    activeProject,
    selectedAsset,
    selectedStudioProject,
    executionStrategies,
    triggerQuickPromptTask,
  } = useMiroScenario();

  const [input, setInput] = useState('');
  const [selectedStrategy, setSelectedStrategy] = useState<ExecutionStrategyId>('hybrid');

  if (!open) return null;

  const quickSuggestions = [
    'Tóm tắt 3 findings chính từ 15 video KOL KANS 377 (res-kans-kol)',
    'Kiểm tra đối soát bài đăng UNKNOWN trên Threads @kemkhongta (#377901)',
    'Chuẩn bị gói xuất bản rev-4 cho TikTok @haodaojrk5 kèm Fingerprint',
    'Rút trích Candidate Workflow từ phiên làm việc KANS 377 hôm nay (C04)',
  ];

  const handleSend = () => {
    const prompt = input.trim();
    if (!prompt) return;
    triggerQuickPromptTask(prompt, selectedStrategy);
    setInput('');
    setOpen(false);
    navigate('/workspace');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1D1C27]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Trợ lý AI Ngữ cảnh KANS 377"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full sm:w-[440px] h-full bg-[#F3EDE0] border-l-[1.5px] border-[#C9BBA0] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#DED6C6] bg-[#FAF5EC] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#DDD2ED] border border-[#9E85D1] flex items-center justify-center text-[#2E1D52]">
              <Sparkles className="size-4" />
            </span>
            <div>
              <h2
                className="text-[18px] font-extrabold text-[#1D1C27]"
                style={{ fontFamily: 'var(--ds-font-display)' }}
              >
                Trợ lý AI Ngữ cảnh.
              </h2>
              <p className="text-[11.5px] text-[#4E4A40] font-medium">
                Gắn kết trực tiếp với {activeProject.code} & Route hiện tại
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-8 h-8 rounded-xl bg-[#E5DEC9] hover:bg-[#D8CEB4] text-[#1D1C27] flex items-center justify-center cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Active Context Card */}
          <div className="ds-tactile-card p-3.5 space-y-2 bg-[#FEFDFA]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E582C]">
                Ngữ cảnh đang mở
              </span>
              <TactileMetaChip label="Route" value={location.pathname} />
            </div>
            <p className="text-[13.5px] font-extrabold text-[#1D1C27]">{activeProject.title}</p>
            <div className="flex flex-wrap gap-1.5 text-[11.5px]">
              <TactileMetaChip label="Asset" value={selectedAsset.id} />
              <TactileMetaChip label="Studio" value={selectedStudioProject.revision} highlight />
            </div>
          </div>

          {/* Execution Strategy Selector (5 Methods) */}
          <div className="space-y-1.5">
            <span className="text-[11.5px] font-extrabold uppercase tracking-wider text-[#4E4A40] block">
              Chọn Phương pháp Thực thi (5 Strategies)
            </span>
            <div className="space-y-1.5">
              {executionStrategies.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedStrategy(st.id)}
                  className={`w-full rounded-[12px] p-2.5 border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    selectedStrategy === st.id
                      ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_2px_0_#6E582C]'
                      : 'bg-[#FEFDFA] border-[#CFC4B0] hover:bg-[#FAF5EC]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-extrabold text-[#1D1C27] truncate">
                      {st.viName}
                    </p>
                    <p className="text-[11px] text-[#7C7465] truncate">{st.estimatedCost}</p>
                  </div>
                  <TactileSemanticBadge tone={st.recommended ? 'success' : 'neutral'}>
                    {st.badge}
                  </TactileSemanticBadge>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Contextual Prompts */}
          <div className="space-y-1.5">
            <span className="text-[11.5px] font-extrabold uppercase tracking-wider text-[#4E4A40] block">
              Gợi ý theo Kịch bản KANS 377
            </span>
            <div className="space-y-1.5">
              {quickSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setInput(s)}
                  className="w-full rounded-[12px] bg-[#FEFDFA] border border-[#CFC4B0] px-3 py-2 text-left text-[12.5px] font-semibold text-[#1D1C27] hover:border-[#8B713E] hover:bg-[#FAF5EC] transition-colors cursor-pointer flex items-start gap-2"
                >
                  <Sparkles className="size-3.5 text-[#6E4CB0] shrink-0 mt-0.5" />
                  <span>{s}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Prompt Input Footer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-[#DED6C6] bg-[#ECE4D3] space-y-2.5 shrink-0"
        >
          <textarea
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập lệnh điều phối cho chiến dịch KANS 377..."
            className="w-full rounded-[14px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-3 text-[13px] text-[#1D1C27] placeholder:text-[#9E9585] focus:outline-none focus:border-[#6E582C]"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#6E582C]">
              Strategy: {selectedStrategy.toUpperCase()}
            </span>
            <TactileButton
              type="submit"
              variant="warm-bronze"
              size="sm"
              disabled={!input.trim()}
              icon={<SendHorizontal className="size-3.5" />}
            >
              Khởi tạo Plan-Act
            </TactileButton>
          </div>
        </form>
      </div>
    </div>
  );
}
