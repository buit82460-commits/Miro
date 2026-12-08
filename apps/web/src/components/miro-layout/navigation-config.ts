import type { ModuleColorId } from '@/features/design-system/tokens/design-tokens';
import type { MiroIllustrationTopic } from '@/features/design-system/assets/MiroIllustrations';

export type NavGroupId =
  | 'workspace'
  | 'automation'
  | 'tools_creation'
  | 'knowledge'
  | 'system';

export type NavTopicId =
  | 'overview'
  | 'ai-workspace'
  | 'projects'
  | 'tasks'
  | 'workflows'
  | 'schedules'
  | 'browser'
  | 'research'
  | 'media-intel'
  | 'studio'
  | 'library'
  | 'publishing'
  | 'knowledge'
  | 'capabilities'
  | 'settings';

export interface NavChildItem {
  id: string;
  label: string;
  to: string;
  badge?: string;
  description?: string;
}

export interface NavTopLevelItem {
  id: string;
  label: string;
  to: string;
  groupId: NavGroupId;
  moduleColor: ModuleColorId;
  topic: NavTopicId;
  illustrationTopic: MiroIllustrationTopic;
  badge?: string;
  children?: NavChildItem[];
}

export interface NavGroupSpec {
  id: NavGroupId;
  label: string;
  items: NavTopLevelItem[];
}

export const TOPIC_TO_ILLUSTRATION_MAP: Record<NavTopicId, MiroIllustrationTopic> = {
  overview: 'research',
  'ai-workspace': 'ai-workspace',
  projects: 'workflow',
  tasks: 'automation',
  workflows: 'workflow',
  schedules: 'automation',
  browser: 'browser',
  research: 'research',
  'media-intel': 'media-studio',
  studio: 'media-studio',
  library: 'resource-library',
  publishing: 'publishing',
  knowledge: 'knowledge',
  capabilities: 'runtime',
  settings: 'system-management',
};

export const IA_V02_NAV_ITEMS: NavTopLevelItem[] = [
  // GROUP 1: WORKSPACE
  {
    id: 'nav-overview',
    label: 'Tổng quan',
    to: '/overview',
    groupId: 'workspace',
    moduleColor: 'sand',
    topic: 'overview',
    illustrationTopic: 'research',
  },
  {
    id: 'nav-ai-workspace',
    label: 'AI Workspace',
    to: '/workspace',
    groupId: 'workspace',
    moduleColor: 'lavender',
    topic: 'ai-workspace',
    illustrationTopic: 'ai-workspace',
    badge: 'Plan-Act',
    children: [
      { id: 'ws-chat', label: 'Hội thoại & Điều phối', to: '/workspace', description: 'Giao việc tự nhiên & chọn chiến lược' },
      { id: 'ws-history', label: 'Lịch sử phiên', to: '/workspace?tab=history', description: 'Các phiên làm việc KANS 377' },
      { id: 'ws-strategy', label: 'Chiến lược & Kế hoạch', to: '/workspace?tab=strategy', description: '5 phương pháp thực thi (Reuse/Hybrid)' },
    ],
  },
  {
    id: 'nav-projects',
    label: 'Dự án',
    to: '/projects',
    groupId: 'workspace',
    moduleColor: 'apricot',
    topic: 'projects',
    illustrationTopic: 'workflow',
    badge: 'KANS 377',
    children: [
      { id: 'prj-all', label: 'Tất cả dự án', to: '/projects' },
      { id: 'prj-kans', label: 'Chiến dịch KANS 377', to: '/projects/proj-kans-377', badge: 'Active' },
      { id: 'prj-context', label: 'Ngữ cảnh & Tài nguyên', to: '/projects/proj-kans-377?tab=context' },
    ],
  },

  // GROUP 2: AUTOMATION & EXECUTION
  {
    id: 'nav-tasks',
    label: 'Công việc',
    to: '/tasks',
    groupId: 'workspace',
    moduleColor: 'apricot',
    topic: 'tasks',
    illustrationTopic: 'automation',
    children: [
      { id: 'tsk-center', label: 'Task Center (Tất cả tác vụ)', to: '/tasks' },
      { id: 'tsk-live', label: 'Live Workspace', to: '/live', badge: 'LIVE' },
      { id: 'tsk-approvals', label: 'Approval Center (Phê duyệt)', to: '/approvals', badge: 'Gate' },
      { id: 'tsk-history', label: 'Execution History (Lịch sử)', to: '/tasks?tab=history' },
    ],
  },
  {
    id: 'nav-workflows',
    label: 'Workflows',
    to: '/workflows',
    groupId: 'automation',
    moduleColor: 'apricot',
    topic: 'workflows',
    illustrationTopic: 'workflow',
    children: [
      { id: 'wf-studio', label: 'Workflow Studio', to: '/workflows' },
      { id: 'wf-builder', label: 'Workflow Builder (KANS Radar)', to: '/workflows/wf-kans-daily-radar', badge: 'v2.1' },
      { id: 'wf-candidates', label: 'Candidate Workflows (C04/C05)', to: '/workflows?tab=candidates' },
    ],
  },
  {
    id: 'nav-schedules',
    label: 'Lịch trình',
    to: '/schedules',
    groupId: 'automation',
    moduleColor: 'apricot',
    topic: 'schedules',
    illustrationTopic: 'automation',
    children: [
      { id: 'sch-dayplan', label: 'Lịch & Day-plan', to: '/schedules' },
      { id: 'sch-reconcile', label: 'Đối soát Slot (Reconcile)', to: '/schedules?tab=reconcile', badge: '1 UNKNOWN' },
    ],
  },

  // GROUP 3: TOOLS & CREATION
  {
    id: 'nav-browser',
    label: 'Browser & Desktop',
    to: '/browser',
    groupId: 'tools_creation',
    moduleColor: 'blue',
    topic: 'browser',
    illustrationTopic: 'browser',
    badge: 'P20',
    children: [
      { id: 'brw-p20', label: 'Browser Workspace (Profile 20)', to: '/browser', badge: 'REA-MẮT' },
      { id: 'brw-desktop', label: 'Desktop Workspace', to: '/desktop', badge: 'Win32' },
    ],
  },
  {
    id: 'nav-research',
    label: 'Nghiên cứu',
    to: '/research',
    groupId: 'tools_creation',
    moduleColor: 'sand',
    topic: 'research',
    illustrationTopic: 'research',
    children: [
      { id: 'res-ws', label: 'Research Workspace', to: '/research' },
      { id: 'res-kans', label: 'Phiên nghiên cứu KANS 377', to: '/research/res-kans-kol', badge: '15 KOLs' },
      { id: 'res-reports', label: 'Báo cáo & Đối chiếu', to: '/research?tab=reports' },
    ],
  },
  {
    id: 'nav-media-intel',
    label: 'Media Intelligence',
    to: '/media-intelligence',
    groupId: 'tools_creation',
    moduleColor: 'pink',
    topic: 'media-intel',
    illustrationTopic: 'media-studio',
    children: [
      { id: 'mi-home', label: 'Phân tích Video & Audio', to: '/media-intelligence' },
      { id: 'mi-detail', label: 'Chi tiết Shot & Transcript', to: '/media-intelligence/analyses/ana-kans-01', badge: '19 Shots' },
      { id: 'mi-compare', label: 'So sánh Media', to: '/media-intelligence?tab=compare' },
    ],
  },
  {
    id: 'nav-studio',
    label: 'Creative Studio',
    to: '/studio',
    groupId: 'tools_creation',
    moduleColor: 'pink',
    topic: 'studio',
    illustrationTopic: 'media-studio',
    badge: '9 Stages',
    children: [
      { id: 'stu-ws', label: 'Studio Workspace (9 Giai đoạn)', to: '/studio' },
      { id: 'stu-brief', label: 'Creative Brief & Kịch bản', to: '/studio/projects/stu-kans-review-01' },
      { id: 'stu-editor', label: 'Video Editor (Timeline)', to: '/editor', badge: 'rev-4' },
      { id: 'stu-renders', label: 'Render & Xuất file', to: '/studio/renders' },
    ],
  },
  {
    id: 'nav-library',
    label: 'Thư viện',
    to: '/library',
    groupId: 'tools_creation',
    moduleColor: 'sand',
    topic: 'library',
    illustrationTopic: 'resource-library',
    children: [
      { id: 'lib-all', label: 'Tất cả tài nguyên', to: '/library' },
      { id: 'lib-col', label: 'Bộ sưu tập KANS 377', to: '/library/collections/col-kans-377' },
      { id: 'lib-asset', label: 'Chi tiết Asset (SHA-256)', to: '/library/assets/ast-kans-kol-01' },
    ],
  },
  {
    id: 'nav-publishing',
    label: 'Xuất bản',
    to: '/publishing',
    groupId: 'tools_creation',
    moduleColor: 'pink',
    topic: 'publishing',
    illustrationTopic: 'publishing',
    children: [
      { id: 'pub-queue', label: 'Hàng đợi & Nhật ký', to: '/publishing' },
      { id: 'pub-compose', label: 'Soạn bài đăng (Write Gate)', to: '/publishing/compose' },
      { id: 'pub-reconcile', label: 'Đối soát UNKNOWN', to: '/publishing/pub-kans-threads-01', badge: 'UNKNOWN' },
    ],
  },

  {
    id: 'nav-hedra',
    label: 'Kênh Hedra',
    to: '/channels',
    groupId: 'tools_creation',
    moduleColor: 'pink',
    topic: 'publishing',
    illustrationTopic: 'publishing',
    badge: 'Clone',
    children: [
      { id: 'hedra-channels', label: 'Kênh', to: '/channels' },
      { id: 'hedra-schedules', label: 'Lịch tự động', to: '/auto-schedules' },
      { id: 'hedra-inbox', label: 'Hộp thư', to: '/inbox' },
      { id: 'hedra-ai', label: 'Trợ lý AI', to: '/ai' },
      { id: 'hedra-wa', label: 'WhatsApp', to: '/whatsapp' },
      { id: 'hedra-media', label: 'Media & Tools', to: '/media-tools' },
      { id: 'hedra-billing', label: 'Bảng giá & API', to: '/billing' },
    ],
  },

  // GROUP 4: KNOWLEDGE & LEARNING
  {
    id: 'nav-knowledge',
    label: 'Knowledge & Skills',
    to: '/knowledge',
    groupId: 'knowledge',
    moduleColor: 'lavender',
    topic: 'knowledge',
    illustrationTopic: 'knowledge',
    badge: '5 Tiers',
    children: [
      { id: 'kn-base', label: 'Knowledge Base', to: '/knowledge' },
      { id: 'kn-evidence', label: 'Evidence Library', to: '/knowledge/evidence' },
      { id: 'kn-experience', label: 'Experience Memory', to: '/knowledge/experience' },
      { id: 'kn-skills', label: 'Skill Library', to: '/skills' },
      // FE-B quyết định: giữ to='/skills/candidates' vì app/skills/validation/page.tsx
      // không tồn tại (lệch spec §13.5 vốn ghi '/skills/validation'); route
      // candidates render KnowledgePage initialTab="validation" nên giữ link này.
      { id: 'kn-validation', label: 'Validation Workspace', to: '/skills/candidates', badge: 'Promote' },
    ],
  },

  // GROUP 5: SYSTEM & GOVERNANCE
  {
    id: 'nav-capabilities',
    label: 'Quản lý hệ thống',
    to: '/system',
    groupId: 'system',
    moduleColor: 'mint',
    topic: 'capabilities',
    illustrationTopic: 'runtime',
    children: [
      { id: 'sys-cap', label: 'Capabilities & Doctor', to: '/capabilities' },
      { id: 'sys-int', label: 'Integrations & Accounts', to: '/integrations' },
      { id: 'sys-run', label: 'Runtime & Recovery', to: '/runtime' },
      { id: 'sys-act', label: 'Activity & Audit', to: '/activity' },
      { id: 'sys-eval', label: 'Evaluation (C13)', to: '/capabilities/evaluation', badge: 'C01-C13' },
    ],
  },
  {
    id: 'nav-settings',
    label: 'Cài đặt',
    to: '/settings',
    groupId: 'system',
    moduleColor: 'sand',
    topic: 'settings',
    illustrationTopic: 'system-management',
  },
];

export const IA_V02_NAV_GROUPS: NavGroupSpec[] = [
  {
    id: 'workspace',
    label: 'BÀN LÀM VIỆC & DỰ ÁN',
    items: IA_V02_NAV_ITEMS.filter((i) => i.groupId === 'workspace'),
  },
  {
    id: 'automation',
    label: 'ĐIỀU PHỐI & TỰ ĐỘNG HÓA',
    items: IA_V02_NAV_ITEMS.filter((i) => i.groupId === 'automation'),
  },
  {
    id: 'tools_creation',
    label: 'CÔNG CỤ, STUDIO & XUẤT BẢN',
    items: IA_V02_NAV_ITEMS.filter((i) => i.groupId === 'tools_creation'),
  },
  {
    id: 'knowledge',
    label: 'TRI THỨC & KỸ NĂNG',
    items: IA_V02_NAV_ITEMS.filter((i) => i.groupId === 'knowledge'),
  },
  {
    id: 'system',
    label: 'QUẢN TRỊ HỆ THỐNG',
    items: IA_V02_NAV_ITEMS.filter((i) => i.groupId === 'system'),
  },
];

export const DEVELOPER_ADVANCED_LINKS = [
  {
    id: 'dev-design-system',
    label: 'Design System Hub (Visual Lab)',
    to: '/design-system',
    badge: 'v1.0',
  },
];

/**
 * FE-B orphan routes (KHÔNG xóa route — chỉ tài liệu hóa đề xuất):
 * - /publish: GIỮ tạm (BE-first dry-run, link sang /publishing). Đề xuất: redirect /publish → /publishing.
 * - /tasks-live: GIỮ tạm (BE live tasks, link sang /tasks). Đề xuất: giữ như diagnostic hoặc redirect → /tasks?tab=live.
 * - /media: GIỮ tạm (studio media debug qua media_intel). Đề xuất: giữ như debug hoặc redirect → /media-intelligence.
 * - /dashboard: REDIRECT hiện hữu → /overview (apps/web/src/app/dashboard/page.tsx). GIỮ redirect.
 */

/**
 * Helper: Determine if a top-level item or any of its children matches the current pathname
 */
export function isNavTopLevelActive(item: NavTopLevelItem, pathname: string): boolean {
  const cleanItemBase = item.to.split('?')[0];
  if (pathname === cleanItemBase || pathname.startsWith(`${cleanItemBase}/`)) {
    return true;
  }
  if (item.children) {
    return item.children.some((child) => {
      const cleanChildBase = child.to.split('?')[0];
      return pathname === cleanChildBase || pathname.startsWith(`${cleanChildBase}/`);
    });
  }
  return false;
}

/**
 * Helper: Resolve breadcrumb info from current pathname
 */
export function resolveBreadcrumbFromPath(pathname: string): {
  groupLabel: string;
  parentItem: NavTopLevelItem;
  activeChild?: NavChildItem;
} {
  for (const group of IA_V02_NAV_GROUPS) {
    for (const item of group.items) {
      if (item.children) {
        const matchedChild = item.children.find((c) => {
          const base = c.to.split('?')[0];
          return pathname === base || (base !== item.to && pathname.startsWith(`${base}/`));
        });
        if (matchedChild) {
          return { groupLabel: group.label, parentItem: item, activeChild: matchedChild };
        }
      }
      const base = item.to.split('?')[0];
      if (pathname === base || pathname.startsWith(`${base}/`)) {
        return { groupLabel: group.label, parentItem: item };
      }
    }
  }
  return {
    groupLabel: 'BÀN LÀM VIỆC & DỰ ÁN',
    parentItem: IA_V02_NAV_ITEMS[0],
  };
}
