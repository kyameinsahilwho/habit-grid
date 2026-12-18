import {
  ArrowLeft,
  Calendar,
  Copy,
  Download,
  Eraser,
  FileText,
  LayoutGrid,
  LayoutTemplate,
  ListChecks,
  Loader,
  Minus,
  Palette,
  Plus,
  Redo2,
  Search,
  Shapes,
  Sliders,
  Sparkles,
  Type,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import { resolveIcon } from '../icons/registry';
import type { IconVariant } from '../icons/types';
import { HabitIcon } from './HabitIcon';

type UiIconComponent = React.ComponentType<{
  className?: string;
  size?: number;
  style?: React.CSSProperties;
}>;

const UI_CHROME_ICONS: Record<string, UiIconComponent> = {
  ArrowLeft,
  Calendar,
  Copy,
  Download,
  Eraser,
  FileText,
  LayoutGrid,
  LayoutTemplate,
  ListChecks,
  Loader,
  Minus,
  Palette,
  Plus,
  Redo2,
  Search,
  Shapes,
  Sliders,
  Sparkles,
  Type,
  Undo2,
  Wand2,
  X,
};

interface LucideIconProps {
  name: string;
  className?: string;
  size?: number;
  style?: React.CSSProperties;
  variant?: IconVariant;
}

/**
 * Renders HabitGrid's custom 32x32 duotone SVG icons for any habit icon ID or
 * legacy Lucide habit icon name. Uses a tree-shaken subset of lucide-react
 * solely for small UI chrome controls.
 */
export function LucideIcon({ name, className, size = 16, style, variant }: LucideIconProps) {
  const custom = resolveIcon(name);
  if (custom) {
    return (
      <HabitIcon
        name={custom.id}
        size={size}
        className={className}
        style={style}
        variant={variant}
      />
    );
  }

  const IconComponent = UI_CHROME_ICONS[name];
  if (!IconComponent) {
    return <HabitIcon name={name} size={size} className={className} style={style} variant={variant} />;
  }

  return <IconComponent className={className} size={size} style={style} />;
}
