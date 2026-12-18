import { describe, it, expect } from 'vitest';
import {
  ALL_ICONS,
  CATEGORY_COUNTS,
  ICON_CATEGORIES,
  LEGACY_ICON_MAP,
  canonicalIconId,
  resolveIcon,
  searchIcons,
  suggestIconForHabitName,
} from '../registry';
import { templates } from '../../lib/templates';

describe('HabitGrid Custom Icon Library', () => {
  it('provides at least 340 individually crafted custom icons (10x original 34)', () => {
    expect(ALL_ICONS.length).toBeGreaterThanOrEqual(340);
    expect(CATEGORY_COUNTS.all).toBe(ALL_ICONS.length);
  });

  it('has unique IDs, valid metadata, and clean inline SVG markup with zero <defs> collisions', () => {
    const ids = new Set<string>();
    const validCategories = new Set(ICON_CATEGORIES.map((c) => c.id));

    for (const icon of ALL_ICONS) {
      expect(ids.has(icon.id), `Duplicate icon id: ${icon.id}`).toBe(false);
      ids.add(icon.id);

      expect(icon.id).toMatch(/^[a-z0-9-]+$/);
      expect(icon.title.trim().length).toBeGreaterThan(0);
      expect(validCategories.has(icon.category), `Invalid category: ${icon.category}`).toBe(true);
      expect(icon.keywords.length).toBeGreaterThan(0);
      expect(icon.svg.trim().length).toBeGreaterThan(15);

      // No <defs>, <linearGradient>, or url(#...) that collide across instances or break PDF export
      expect(icon.svg, `Icon ${icon.id} must not contain <defs>`).not.toContain('<defs');
      expect(icon.svg, `Icon ${icon.id} must not contain url(#`).not.toContain('url(#');
    }
  });

  it('every category has icons and a valid representative icon', () => {
    for (const cat of ICON_CATEGORIES) {
      expect(CATEGORY_COUNTS[cat.id], `Empty category: ${cat.id}`).toBeGreaterThan(0);
      expect(resolveIcon(cat.icon), `Invalid category icon: ${cat.icon}`).toBeDefined();
    }
  });

  it('maps every legacy Lucide alias to a valid custom icon', () => {
    for (const [legacy, target] of Object.entries(LEGACY_ICON_MAP)) {
      const resolved = resolveIcon(legacy);
      expect(resolved, `Legacy icon "${legacy}" -> "${target}" failed to resolve`).toBeDefined();
      expect(resolved?.id).toBe(target);
    }
  });

  it('resolves every icon used across all 18 built-in templates', () => {
    const allTemplates = Object.values(templates);
    expect(allTemplates.length).toBeGreaterThanOrEqual(18);
    for (const tpl of allTemplates) {
      for (const habit of tpl.habits) {
        const resolved = resolveIcon(habit.icon);
        expect(
          resolved,
          `Template "${tpl.slug}" habit "${habit.name}" icon "${habit.icon}" failed to resolve`
        ).toBeDefined();
      }
    }
  });

  it('supports smart multi-token keyword and category search', () => {
    expect(searchIcons('').length).toBe(ALL_ICONS.length);
    expect(searchIcons('water')[0]?.id).toBe('water-droplet');
    expect(searchIcons('meditation').some((i) => i.id === 'lotus-meditation')).toBe(true);
    expect(searchIcons('deep work').some((i) => i.id === 'laptop-code')).toBe(true);
    expect(searchIcons('run', 'fitness').length).toBeGreaterThan(0);
    expect(searchIcons('zzzz-nonexistent-icon').length).toBe(0);
  });

  it('suggests fitting custom icons from natural habit names', () => {
    expect(suggestIconForHabitName('Drink 2L water')).toBe('water-droplet');
    expect(suggestIconForHabitName('Morning meditation')).toBe('lotus-meditation');
    expect(suggestIconForHabitName('Read 20 pages')).toBe('open-book');
    expect(canonicalIconId('Droplet')).toBe('water-droplet');
  });
});
