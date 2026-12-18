export type IconCategoryId =
  | 'fitness'
  | 'health'
  | 'nutrition'
  | 'sleep'
  | 'mind'
  | 'learning'
  | 'work'
  | 'creative'
  | 'home'
  | 'finance'
  | 'social'
  | 'nature'
  | 'routine'
  | 'milestones'
  | 'recovery';

export type IconVariant = 'duotone' | 'ink' | 'bold';

export interface IconCategoryMeta {
  id: IconCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  /** Icon id used to represent the category chip */
  icon: string;
}

export interface HabitIconDef {
  /** Unique kebab-case identifier, e.g. "dumbbell" */
  id: string;
  /** Human-friendly display title */
  title: string;
  /** Category bucket */
  category: IconCategoryId;
  /** Search aliases and related habit phrases */
  keywords: string[];
  /**
   * Inner SVG markup for a 32x32 viewBox.
   * Uses `currentColor` and `.hg-fill` / `.hg-fill-deep` / `.hg-solid` / `.hg-detail`
   * classes so every icon adapts to any theme color, dark/light surface, and
   * print/PDF variant with zero <defs> ID collisions.
   */
  svg: string;
}
