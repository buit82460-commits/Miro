import type { Metadata } from 'next';
import { DesignSystemHub } from '@/features/design-system/hub/DesignSystemHub';

export const metadata: Metadata = {
  title: 'Visual Foundation Lab — Miro Design System',
  description:
    'Interactive Visual Foundation Lab for comparing fonts, module color ramps, tactile materials, SVG illustrations, and composed variants.',
};

export default function VisualFoundationLabPage() {
  return <DesignSystemHub initialArea="visual-lab" initialLabTab="lab-01" />;
}
