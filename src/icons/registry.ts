import type { HabitIconDef, IconCategoryId } from './types';
import { ICON_CATEGORIES } from './categories';
import { LEGACY_ICON_MAP } from './compat';

import { FITNESS_ICONS } from './categories/fitness';
import { HEALTH_ICONS } from './categories/health';
import { NUTRITION_ICONS } from './categories/nutrition';
import { SLEEP_ICONS } from './categories/sleep';
import { MIND_ICONS } from './categories/mind';
import { LEARNING_ICONS } from './categories/learning';
import { WORK_ICONS } from './categories/work';
import { CREATIVE_ICONS } from './categories/creative';
import { HOME_ICONS } from './categories/home';
import { FINANCE_ICONS } from './categories/finance';
import { SOCIAL_ICONS } from './categories/social';
import { NATURE_ICONS } from './categories/nature';
import { ROUTINE_ICONS } from './categories/routine';
import { MILESTONES_ICONS } from './categories/milestones';
import { RECOVERY_ICONS } from './categories/recovery';

export const ALL_ICONS: HabitIconDef[] = [
  ...FITNESS_ICONS,
  ...HEALTH_ICONS,
  ...NUTRITION_ICONS,
  ...SLEEP_ICONS,
  ...MIND_ICONS,
  ...LEARNING_ICONS,
  ...WORK_ICONS,
  ...CREATIVE_ICONS,
  ...HOME_ICONS,
  ...FINANCE_ICONS,
  ...SOCIAL_ICONS,
  ...NATURE_ICONS,
  ...ROUTINE_ICONS,
  ...MILESTONES_ICONS,
  ...RECOVERY_ICONS,
];

export const ICON_BY_ID: Map<string, HabitIconDef> = new Map(
  ALL_ICONS.map((icon) => [icon.id, icon])
);

export const ICONS_BY_CATEGORY: Record<IconCategoryId, HabitIconDef[]> = {
  fitness: FITNESS_ICONS,
  health: HEALTH_ICONS,
  nutrition: NUTRITION_ICONS,
  sleep: SLEEP_ICONS,
  mind: MIND_ICONS,
  learning: LEARNING_ICONS,
  work: WORK_ICONS,
  creative: CREATIVE_ICONS,
  home: HOME_ICONS,
  finance: FINANCE_ICONS,
  social: SOCIAL_ICONS,
  nature: NATURE_ICONS,
  routine: ROUTINE_ICONS,
  milestones: MILESTONES_ICONS,
  recovery: RECOVERY_ICONS,
};

export const CATEGORY_COUNTS: Record<IconCategoryId | 'all', number> = {
  all: ALL_ICONS.length,
  fitness: FITNESS_ICONS.length,
  health: HEALTH_ICONS.length,
  nutrition: NUTRITION_ICONS.length,
  sleep: SLEEP_ICONS.length,
  mind: MIND_ICONS.length,
  learning: LEARNING_ICONS.length,
  work: WORK_ICONS.length,
  creative: CREATIVE_ICONS.length,
  home: HOME_ICONS.length,
  finance: FINANCE_ICONS.length,
  social: SOCIAL_ICONS.length,
  nature: NATURE_ICONS.length,
  routine: ROUTINE_ICONS.length,
  milestones: MILESTONES_ICONS.length,
  recovery: RECOVERY_ICONS.length,
};

const CATEGORY_LABEL_MAP = new Map(
  ICON_CATEGORIES.map((c) => [c.id, c.label.toLowerCase()])
);

/**
 * Resolves either a custom icon ID (e.g. "water-droplet") or a legacy Lucide
 * name (e.g. "Droplet") to its HabitIconDef.
 */
export function resolveIcon(nameOrId?: string | null): HabitIconDef | undefined {
  if (!nameOrId) return undefined;
  const direct = ICON_BY_ID.get(nameOrId);
  if (direct) return direct;

  const mappedId = LEGACY_ICON_MAP[nameOrId];
  if (mappedId) {
    return ICON_BY_ID.get(mappedId);
  }

  // Case-insensitive & normalized kebab lookup fallback
  const normalized = nameOrId
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase();
  return ICON_BY_ID.get(normalized);
}

/**
 * Canonical custom icon ID for storage / comparison.
 */
export function canonicalIconId(nameOrId: string): string {
  return resolveIcon(nameOrId)?.id ?? nameOrId;
}

/**
 * Smart multi-token search across icon title, ID, category label, and keywords.
 */
export function searchIcons(query: string, category: IconCategoryId | 'all' = 'all'): HabitIconDef[] {
  const pool = category === 'all' ? ALL_ICONS : ICONS_BY_CATEGORY[category] || ALL_ICONS;
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return pool;

  const tokens = trimmed.split(/\s+/).filter(Boolean);

  const scored: { icon: HabitIconDef; score: number }[] = [];
  for (const icon of pool) {
    const title = icon.title.toLowerCase();
    const id = icon.id.toLowerCase();
    const catLabel = CATEGORY_LABEL_MAP.get(icon.category) || '';
    const keywords = icon.keywords.map((k) => k.toLowerCase());

    let total = 0;
    let matchedAll = true;

    for (const token of tokens) {
      let best = 0;
      if (title === token || id === token) best = 100;
      else if (title.startsWith(token)) best = 75;
      else if (id.startsWith(token)) best = 65;
      else if (title.split(/\W+/).some((w) => w.startsWith(token))) best = 55;
      else if (title.includes(token)) best = 40;
      else if (keywords.some((k) => k === token)) best = 50;
      else if (keywords.some((k) => k.startsWith(token))) best = 35;
      else if (keywords.some((k) => k.includes(token))) best = 22;
      else if (id.includes(token)) best = 18;
      else if (catLabel.includes(token)) best = 12;

      if (best === 0) {
        matchedAll = false;
        break;
      }
      total += best;
    }

    if (matchedAll) {
      scored.push({ icon, score: total });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.icon.title.localeCompare(b.icon.title))
    .map((s) => s.icon);
}

/**
 * Suggests a fitting custom icon ID based on the habit name the user types.
 * Scores all meaningful words against the icon index so specific nouns
 * ("water", "meditation", "read") outrank generic verbs ("drink", "daily").
 */
export function suggestIconForHabitName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 3) return null;

  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'day', 'daily', 'every', 'min', 'mins',
    'hour', 'hours', 'time', 'times', 'more', 'less', 'take', 'make', 'keep',
    'do', 'get', 'eat', 'drink', 'morning', 'night', 'evening', 'before', 'after',
  ]);

  const rawWords = trimmed
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
  if (rawWords.length === 0) return null;

  const fullMatch = searchIcons(trimmed);
  if (fullMatch.length > 0) return fullMatch[0].id;

  const specificWords = rawWords.filter((w) => !stopWords.has(w));
  const candidateWords = specificWords.length > 0 ? specificWords : rawWords;

  const scores = new Map<string, number>();
  for (const w of candidateWords) {
    const matches = searchIcons(w);
    matches.slice(0, 5).forEach((icon, rank) => {
      const weight = 10 - rank * 2;
      scores.set(icon.id, (scores.get(icon.id) ?? 0) + weight);
    });
  }

  let bestId: string | null = null;
  let bestScore = -1;
  for (const [id, score] of scores) {
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }
  return bestId;
}

export { ICON_CATEGORIES } from './categories';
export { LEGACY_ICON_MAP } from './compat';
export type { HabitIconDef, IconCategoryId, IconCategoryMeta, IconVariant } from './types';
