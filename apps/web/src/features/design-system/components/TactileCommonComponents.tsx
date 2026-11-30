"use client";

import React, { useEffect, useRef } from 'react';
import {
  CheckCircle2,
  CircleAlert,
  CircleCheck,
  CircleX,
  Info,
  Loader2,
  Search,
  UploadCloud,
  X,
} from 'lucide-react';
import { MODULE_COLOR_RAMPS, type ModuleColorId } from '../tokens/design-tokens';
import { MiroModuleIllustration, type MiroIllustrationTopic } from '../assets/MiroIllustrations';

/* ============================================================================
   1. TACTILE BUTTON (AIO English Physical Lip + Pill & Rounded Variants)
   ============================================================================ */

export type TactileButtonVariant =
  | 'tactile-pill' // White surface + warm bronze border & bottom lip (signature AIO English CTA)
  | 'primary-ink'  // Deep charcoal ink + dark lip (like "AI soạn giúp" / active modal pill)
  | 'warm-bronze'  // Solid warm bronze + deep lip (like "Tiếp theo" / "Bộ từ của bản thân")
  | 'module-tint'  // Tinted by module color + module lip
  | 'ghost'        // Subtle paper hover without lip
  | 'destructive'; // Crimson semantic destructive

export type TactileButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface TactileButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: TactileButtonVariant;
  size?: TactileButtonSize;
  moduleColor?: ModuleColorId;
  loading?: boolean;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  pill?: boolean;
}

export function TactileButton({
  variant = 'tactile-pill',
  size = 'md',
  moduleColor = 'lavender',
  loading = false,
  icon,
  trailingIcon,
  pill = true,
  className = '',
  children,
  disabled,
  ...props
}: TactileButtonProps) {
  const ramp = MODULE_COLOR_RAMPS[moduleColor];

  const sizeClasses: Record<TactileButtonSize, string> = {
    xs: 'h-7 px-2.5 text-[12px] gap-1.5',
    sm: 'h-8 px-3.5 text-[13px] gap-1.5',
    md: 'h-9 px-4 text-[13.5px] gap-2',
    lg: 'h-11 px-5 text-[14.5px] gap-2.5',
  };

  const radiusClass = pill ? 'rounded-full' : 'rounded-[12px]';

  let variantClass = '';
  let inlineStyle: React.CSSProperties | undefined = undefined;

  if (variant === 'tactile-pill') {
    variantClass = 'ds-btn-tactile font-semibold';
  } else if (variant === 'primary-ink') {
    variantClass = 'ds-btn-ink font-semibold';
  } else if (variant === 'warm-bronze') {
    variantClass = 'ds-btn-bronze font-semibold';
  } else if (variant === 'ghost') {
    variantClass =
      'bg-transparent text-[var(--ds-ink-secondary)] hover:bg-[#E7DEC9]/60 hover:text-[var(--ds-ink-primary)] font-medium border border-transparent';
  } else if (variant === 'destructive') {
    variantClass =
      'bg-[#FCE6E6] text-[#8A1C1C] border-[1.5px] border-[#C95B5B] shadow-[0_2.5px_0_#A63A3A] hover:bg-[#FAD4D4] active:translate-y-[1px] font-semibold';
  } else if (variant === 'module-tint') {
    variantClass = 'font-semibold transition-transform duration-100 hover:-translate-y-[1px] active:translate-y-[1px]';
    inlineStyle = {
      backgroundColor: ramp.roles.surface,
      color: ramp.roles.ink,
      border: `1.5px solid ${ramp.roles.border}`,
      boxShadow: `0 2.5px 0 ${ramp.roles.lip}`,
    };
  }

  return (
    <button
      type="button"
      disabled={disabled || loading}
      style={inlineStyle}
      className={`inline-flex items-center justify-center whitespace-nowrap select-none cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${sizeClasses[size]} ${radiusClass} ${variantClass} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin shrink-0" /> : icon}
      {children && <span>{children}</span>}
      {!loading && trailingIcon}
    </button>
  );
}

/* ============================================================================
   2. MODULE CARD (Top 7 Illustrated Cards in AIO English Dashboard)
   ============================================================================ */

export interface TactileModuleCardProps {
  topic: MiroIllustrationTopic;
  moduleColor: ModuleColorId;
  countBadge: string;
  title: string;
  description: string;
  active?: boolean;
  onClick?: () => void;
  showWashiTape?: boolean;
}

export function TactileModuleCard({
  topic,
  moduleColor,
  countBadge,
  title,
  description,
  active = false,
  onClick,
  showWashiTape = true,
}: TactileModuleCardProps) {
  const ramp = MODULE_COLOR_RAMPS[moduleColor];

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      style={{
        backgroundColor: ramp.roles.surface,
        borderColor: active ? ramp.roles.accent : ramp.roles.border,
        boxShadow: active
          ? `0 calc(var(--ds-lip-depth) + 1px) 0 ${ramp.roles.accent}, 0 8px 20px rgba(29,28,39,0.12)`
          : `0 var(--ds-lip-depth) 0 ${ramp.roles.lip}, 0 4px 10px rgba(29,28,39,0.05)`,
      }}
      className="relative flex flex-col justify-between p-4 pt-5 rounded-[var(--ds-radius-lg)] border-[1.5px] ds-texture-dots transition-all duration-150 hover:-translate-y-1 cursor-pointer select-none min-h-[215px] overflow-visible"
    >
      {/* Top Washi Tape Strip */}
      {showWashiTape && (
        <div
          className="ds-washi-tape absolute -top-[6px] left-1/2 -translate-x-1/2"
          style={{ backgroundColor: ramp.roles.border }}
        />
      )}

      <div>
        {/* Upper Pill Count Badge */}
        <span
          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold tracking-wider uppercase bg-[#FEFDFA]/90 border shadow-2xs"
          style={{
            color: ramp.roles.ink,
            borderColor: ramp.roles.border,
          }}
        >
          {countBadge}
        </span>

        {/* Title with signature period */}
        <h3
          className="mt-2.5 text-[18px] font-extrabold leading-tight tracking-tight"
          style={{ color: '#1D1C27', fontFamily: 'var(--ds-font-display)' }}
        >
          {title}
        </h3>

        {/* Short 2-line Subtitle */}
        <p className="mt-1 text-[12.5px] leading-snug font-medium opacity-85" style={{ color: ramp.roles.ink }}>
          {description}
        </p>
      </div>

      {/* Bottom Custom Multi-layer SVG Illustration */}
      <div className="mt-3 flex items-end justify-center pt-1">
        <MiroModuleIllustration topic={topic} className="w-32 h-22" />
      </div>
    </div>
  );
}

/* ============================================================================
   3. MODULE HEADER BANNER (Like AIO English "Học qua gõ câu." & "Từ vựng.")
   ============================================================================ */

export interface TactilePageHeaderProps {
  topic: MiroIllustrationTopic;
  moduleColor: ModuleColorId;
  title: string;
  subtitle?: string;
  pills?: { id: string; label: string; icon?: React.ReactNode; active?: boolean; onClick?: () => void }[];
  action?: React.ReactNode;
}

export function TactilePageHeader({
  topic,
  moduleColor,
  title,
  subtitle,
  pills,
  action,
}: TactilePageHeaderProps) {
  const ramp = MODULE_COLOR_RAMPS[moduleColor];

  return (
    <div
      style={{
        backgroundColor: ramp.roles.surface,
        borderColor: ramp.roles.border,
        boxShadow: `0 var(--ds-lip-depth) 0 ${ramp.roles.lip}, 0 4px 12px rgba(29,28,39,0.06)`,
      }}
      className="relative overflow-hidden rounded-[var(--ds-radius-xl)] border-[1.5px] px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
    >
      {/* Subtle 4-point sparkle watermark motif on right (exactly like AIO English header) */}
      <svg
        viewBox="0 0 200 100"
        fill="none"
        className="absolute right-12 top-1/2 -translate-y-1/2 w-48 h-28 pointer-events-none opacity-45"
        aria-hidden="true"
      >
        <path
          d="M130 5L142 38L178 50L142 62L130 95L118 62L82 50L118 38Z"
          fill={ramp.roles.motif}
        />
        <path
          d="M45 18L49 29L60 33L49 37L45 48L41 37L30 33L41 29Z"
          fill={ramp.roles.motif}
        />
      </svg>

      <div className="relative z-10 space-y-2.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FEFDFA]/80 border border-white/60 flex items-center justify-center shadow-2xs shrink-0">
            <MiroModuleIllustration topic={topic} className="w-8 h-8" />
          </div>
          <div>
            <h1
              className="text-[23px] font-extrabold tracking-tight text-[#1D1C27]"
              style={{ fontFamily: 'var(--ds-font-display)' }}
            >
              {title.endsWith('.') ? title : `${title}.`}
            </h1>
            {subtitle && (
              <p className="text-[13px] font-medium" style={{ color: ramp.roles.ink }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {pills && pills.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {pills.map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={pill.onClick}
                style={
                  pill.active
                    ? {
                        backgroundColor: '#FEFDFA',
                        color: '#1D1C27',
                        borderColor: ramp.roles.accent,
                        boxShadow: `0 2px 0 ${ramp.roles.accent}`,
                      }
                    : {
                        backgroundColor: 'rgba(254, 253, 250, 0.65)',
                        color: ramp.roles.ink,
                        borderColor: 'rgba(255, 255, 255, 0.8)',
                      }
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[12.5px] font-bold border-[1.5px] transition-all cursor-pointer hover:bg-[#FEFDFA]"
              >
                {pill.icon}
                <span>{pill.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {action && <div className="relative z-10 shrink-0">{action}</div>}
    </div>
  );
}

/* ============================================================================
   4. SEMANTIC BADGE & METADATA CHIP (DHTN V3 rigor + Tactile palette)
   ============================================================================ */

export type SemanticBadgeTone =
  | 'success'
  | 'info'
  | 'warning'
  | 'error'
  | 'approval'
  | 'blocked'
  | 'unknown'
  | 'neutral';

export function TactileSemanticBadge({
  tone = 'neutral',
  children,
  icon,
  dot = true,
}: {
  tone?: SemanticBadgeTone;
  children: React.ReactNode;
  icon?: React.ReactNode;
  dot?: boolean;
}) {
  const styles: Record<SemanticBadgeTone, { bg: string; fg: string; border: string }> = {
    success: { bg: 'var(--sem-success-bg)', fg: 'var(--sem-success-fg)', border: 'var(--sem-success-border)' },
    info: { bg: 'var(--sem-info-bg)', fg: 'var(--sem-info-fg)', border: 'var(--sem-info-border)' },
    warning: { bg: 'var(--sem-warning-bg)', fg: 'var(--sem-warning-fg)', border: 'var(--sem-warning-border)' },
    error: { bg: 'var(--sem-error-bg)', fg: 'var(--sem-error-fg)', border: 'var(--sem-error-border)' },
    approval: { bg: 'var(--sem-approval-bg)', fg: 'var(--sem-approval-fg)', border: 'var(--sem-approval-border)' },
    blocked: { bg: 'var(--sem-blocked-bg)', fg: 'var(--sem-blocked-fg)', border: 'var(--sem-blocked-border)' },
    unknown: { bg: 'var(--sem-unknown-bg)', fg: 'var(--sem-unknown-fg)', border: 'var(--sem-unknown-border)' },
    neutral: { bg: 'var(--sem-neutral-bg)', fg: 'var(--sem-neutral-fg)', border: 'var(--sem-neutral-border)' },
  };

  const s = styles[tone];

  return (
    <span
      style={{
        backgroundColor: s.bg,
        color: s.fg,
        borderColor: s.border,
      }}
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-bold border whitespace-nowrap"
    >
      {icon ? (
        icon
      ) : dot ? (
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: s.fg }} />
      ) : null}
      <span>{children}</span>
    </span>
  );
}

/**
 * Distinct shape from Semantic Badge (per DHTN V3 rule: Metadata chip = rounded-md, fixed neutral/earthy tone)
 */
export function TactileMetaChip({
  label,
  value,
  highlight = false,
}: {
  label?: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11.5px] font-bold tabular-nums ${
        highlight
          ? 'bg-[#6E582C] text-[#FEFDFA]'
          : 'bg-[#EDE3CE] text-[#4E4A40]'
      }`}
    >
      {label && <span className="opacity-75 font-medium">{label}</span>}
      <span>{value}</span>
    </span>
  );
}

/* ============================================================================
   5. TACTILE INPUT, SEARCH, TEXTAREA & FORM FIELD
   ============================================================================ */

export function TactileFormField({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[13px] font-bold text-[#1D1C27]">
        {label}
        {required && <span className="text-[#8A1C1C] ml-1">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-[12px] font-semibold text-[#8A1C1C] flex items-center gap-1">
          <CircleAlert className="size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-[12px] text-[#7C7465]">{hint}</p>
      ) : null}
    </div>
  );
}

export interface TactileInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  icon?: React.ReactNode;
  clearable?: boolean;
  onClear?: () => void;
}

export function TactileInput({
  hasError,
  icon,
  clearable,
  onClear,
  className = '',
  value,
  ...props
}: TactileInputProps) {
  const hasVal = value !== undefined && String(value).trim().length > 0;

  return (
    <div className="relative flex items-center w-full">
      {icon && <span className="absolute left-3 text-[#7C7465] pointer-events-none">{icon}</span>}
      <input
        value={value}
        data-has-value={hasVal ? 'true' : undefined}
        className={`w-full h-10 rounded-[12px] bg-[#FEFDFA] border-[1.5px] px-3.5 text-[14px] text-[#1D1C27] placeholder:text-[#9E9585] transition-all focus:outline-none ${
          icon ? 'pl-9' : ''
        } ${clearable && hasVal ? 'pr-9' : ''} ${
          hasError
            ? 'border-[#C95B5B] bg-[#FFF8F8] focus:ring-2 focus:ring-[#C95B5B]/25'
            : hasVal
            ? 'border-[#9B8043] bg-[#FAF5EC]/60'
            : 'border-[#CFC4B0] hover:border-[#B5A58B] focus:border-[#6E582C] focus:ring-2 focus:ring-[#9B8043]/20'
        } disabled:bg-[#EDE8DE] disabled:text-[#9E9585] disabled:cursor-not-allowed ${className}`}
        {...props}
      />
      {clearable && hasVal && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Xóa nội dung"
          className="absolute right-2.5 p-1 rounded-full text-[#7C7465] hover:bg-[#E8DFCE] hover:text-[#1D1C27] cursor-pointer"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

/* ============================================================================
   6. TACTILE MODAL / DIALOG (Inspired by AIO English "Tạo từ vựng" + DHTN V3 rules)
   ============================================================================ */

export type TactileModalSize = 'sm' | 'md' | 'lg' | 'xl';

export function TactileModal({
  open,
  onClose,
  title,
  quotaBadge,
  size = 'md',
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  quotaBadge?: string;
  size?: TactileModalSize;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const sizeMap: Record<TactileModalSize, string> = {
    sm: 'sm:max-w-md',
    md: 'sm:max-w-2xl',
    lg: 'sm:max-w-4xl',
    xl: 'sm:max-w-[1080px]',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D1C27]/45 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Per DHTN V3 rule §13: max-h-[85vh] flex flex-col on container; click outside does NOT auto-dismiss form data */}
      <div
        className={`w-full ${sizeMap[size]} max-h-[85vh] flex flex-col rounded-[24px] bg-[#F3EDE0] border-[1.5px] border-[#C9BBA0] shadow-[var(--ds-shadow-modal)] overflow-hidden`}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-b border-[#DED6C6]">
          <h2
            className="text-[20px] font-extrabold text-[#1D1C27]"
            style={{ fontFamily: 'var(--ds-font-display)' }}
          >
            {title}
          </h2>
          <div className="flex items-center gap-2.5">
            {quotaBadge && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold bg-[#E5DEC9] text-[#4E4A40]">
                ✦ {quotaBadge}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp thoại"
              className="w-8 h-8 rounded-xl bg-[#E5DEC9] hover:bg-[#D8CEB4] text-[#1D1C27] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-4">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-t border-[#DED6C6] bg-[#ECE4D3]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   7. TACTILE TOAST (4 Variants per DHTN V3 §17 + Tactile Paper Card)
   ============================================================================ */

export type TactileToastVariant = 'success' | 'info' | 'warning' | 'error';

export function TactileToastCard({
  variant,
  title,
  message,
  onClose,
}: {
  variant: TactileToastVariant;
  title: string;
  message?: string;
  onClose?: () => void;
}) {
  const spec: Record<
    TactileToastVariant,
    { accent: string; tint: string; icon: React.ReactNode }
  > = {
    success: {
      accent: '#185C37',
      tint: 'rgba(46, 125, 79, 0.12)',
      icon: <CircleCheck className="size-5 text-[#185C37] shrink-0" />,
    },
    info: {
      accent: '#1E4E79',
      tint: 'rgba(60, 127, 184, 0.12)',
      icon: <Info className="size-5 text-[#1E4E79] shrink-0" />,
    },
    warning: {
      accent: '#7A4B0A',
      tint: 'rgba(200, 103, 40, 0.14)',
      icon: <CircleAlert className="size-5 text-[#7A4B0A] shrink-0" />,
    },
    error: {
      accent: '#8A1C1C',
      tint: 'rgba(138, 28, 28, 0.13)',
      icon: <CircleX className="size-5 text-[#8A1C1C] shrink-0" />,
    },
  };

  const current = spec[variant];

  return (
    <div
      style={{
        backgroundImage: `linear-gradient(90deg, ${current.tint} 0%, rgba(254,253,250,0) 55%)`,
      }}
      className="w-full max-w-[380px] rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] shadow-[0_3px_0_#C2B295,0_10px_24px_rgba(29,28,39,0.12)] p-3.5 flex items-start gap-3 pointer-events-auto"
    >
      <div className="mt-0.5">{current.icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-extrabold text-[#1D1C27] leading-snug">{title}</p>
        {message && <p className="mt-0.5 text-[12.5px] text-[#4E4A40] leading-snug">{message}</p>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-1 rounded-lg text-[#7C7465] hover:bg-[#EDE8DE] hover:text-[#1D1C27] cursor-pointer"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

/* ============================================================================
   8. TACTILE FILE UPLOADER (2 Axes: Trigger A/B + Display C/D per DHTN V3 §16)
   ============================================================================ */

export interface UploadedFileDemoItem {
  id: string;
  name: string;
  sizeLabel: string;
  ext: string;
  status: 'verified' | 'pending';
}

export function TactileDropzone({
  onFilesAdded,
  maxSizeLabel = 'Định dạng: .mp4, .mov, .mp3, .srt, .json, .pdf, .png; tối đa 500MB (Miro Media/Artifact Contract)',
}: {
  onFilesAdded: (files: { name: string; sizeLabel: string; ext: string }[]) => void;
  maxSizeLabel?: string;
}) {
  const [isDragging, setIsDragging] = React.useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileList = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const mapped = Array.from(list).map((f) => {
      const kb = Math.max(1, Math.round(f.size / 1024));
      const sizeLabel = kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
      const parts = f.name.split('.');
      const ext = parts.length > 1 ? parts[parts.length - 1].toUpperCase().slice(0, 4) : 'FILE';
      return { name: f.name, sizeLabel, ext };
    });
    onFilesAdded(mapped);
  };

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFileList(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      className={`rounded-[18px] border-2 border-dashed p-6 text-center transition-all cursor-pointer select-none ${
        isDragging
          ? 'border-[#6E4CB0] bg-[#F4F0FA]'
          : 'border-[#B5A58B] bg-[#FAF5EC]/80 hover:border-[#8B713E] hover:bg-[#FAF5EC]'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFileList(e.target.files);
          e.target.value = '';
        }}
      />
      <div className="w-12 h-12 rounded-2xl bg-[#EFE6D1] border border-[#C9BBA0] mx-auto flex items-center justify-center text-[#6E582C]">
        <UploadCloud className="size-6" />
      </div>
      <p className="mt-3 text-[14px] font-bold text-[#1D1C27]">
        {isDragging ? (
          <span className="text-[#6E4CB0]">Thả tệp vào khay tài nguyên Miro</span>
        ) : (
          <>
            <span className="underline decoration-[#8B713E] decoration-2 underline-offset-3 text-[#6E582C]">
              Click để chọn tệp
            </span>{' '}
            hoặc kéo thả trực tiếp vào đây
          </>
        )}
      </p>
      <p className="mt-1 text-[12px] text-[#7C7465]">{maxSizeLabel}</p>
    </div>
  );
}
