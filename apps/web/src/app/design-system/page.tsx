import type { Metadata } from 'next';
import { DesignSystemHub } from '@/features/design-system/hub/DesignSystemHub';

export const metadata: Metadata = {
  title: 'Miro Design System & Visual Foundation Lab — Tactile Intelligent Workspace',
  description:
    'Isolated Phase 01 Design System Hub and Visual Foundation Lab for Miro, inspired by AIO English visual language and DHTN V3 engineering rigor.',
};

export default function DesignSystemPage() {
  return <DesignSystemHub initialArea="visual-lab" initialLabTab="lab-01" />;
}
