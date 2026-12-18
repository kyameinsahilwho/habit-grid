import { useState, useMemo, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ALL_ICONS,
  CATEGORY_COUNTS,
  ICON_CATEGORIES,
  canonicalIconId,
  resolveIcon,
  searchIcons,
} from '../icons/registry';
import type { HabitIconDef, IconCategoryId, IconVariant } from '../icons/types';
import { HabitIcon } from './HabitIcon';

const RECENT_STORAGE_KEY = 'habitgrid_recent_icons_v1';
const MAX_RECENT = 12;

function loadRecentIcons(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string' && Boolean(resolveIcon(id)));
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function saveRecentIcon(iconId: string) {
  if (typeof window === 'undefined') return;
  try {
    const canonical = canonicalIconId(iconId);
    const existing = loadRecentIcons().filter((id) => canonicalIconId(id) !== canonical);
    const next = [canonical, ...existing].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

interface IconPickerProps {
  selectedIcon?: string;
  iconVariant?: IconVariant;
  onChangeVariant?: (variant: IconVariant) => void;
  onSelect: (iconId: string) => void;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
}

type CategoryTab = 'all' | 'recent' | IconCategoryId;

export function IconPicker({
  selectedIcon,
  iconVariant = 'duotone',
  onChangeVariant,
  onSelect,
  onClose,
  triggerRef,
}: IconPickerProps) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryTab>('all');
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentIcons());
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [hoveredIcon, setHoveredIcon] = useState<HabitIconDef | null>(null);
  const [mounted, setMounted] = useState(false);

  const popoverRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const activeCanonical = selectedIcon ? canonicalIconId(selectedIcon) : undefined;

  useEffect(() => {
    setMounted(true);
  }, []);

  const recentIcons = useMemo(() => {
    const list: HabitIconDef[] = [];
    for (const id of recentIds) {
      const def = resolveIcon(id);
      if (def) list.push(def);
    }
    return list;
  }, [recentIds]);

  const iconsToRender = useMemo(() => {
    if (search.trim()) {
      const scope =
        activeCategory === 'recent' || activeCategory === 'all' ? 'all' : activeCategory;
      return searchIcons(search, scope);
    }
    if (activeCategory === 'recent') return recentIcons;
    if (activeCategory === 'all') return ALL_ICONS;
    return searchIcons('', activeCategory);
  }, [search, activeCategory, recentIcons]);

  // Reset focused index when result set changes
  useEffect(() => {
    setFocusedIdx(0);
  }, [search, activeCategory]);

  // Preview icon defaults to hovered -> focused -> selected -> first icon
  const previewIcon =
    hoveredIcon ||
    iconsToRender[focusedIdx] ||
    (activeCanonical ? resolveIcon(activeCanonical) : undefined) ||
    ALL_ICONS[0];

  const previewCategoryLabel = useMemo(() => {
    if (!previewIcon) return '';
    return ICON_CATEGORIES.find((c) => c.id === previewIcon.category)?.label ?? previewIcon.category;
  }, [previewIcon]);

  const handleSelectIcon = useCallback(
    (iconId: string) => {
      saveRecentIcon(iconId);
      setRecentIds(loadRecentIcons());
      onSelect(iconId);
      onClose();
    },
    [onSelect, onClose]
  );

  // Viewport-aware smart positioning (auto-flip above/below, clamp left/right)
  const [position, setPosition] = useState<React.CSSProperties>({
    position: 'fixed',
    top: '-9999px',
    left: '-9999px',
    visibility: 'hidden',
  });

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const margin = 12;
    const popoverWidth = Math.min(480, window.innerWidth - margin * 2);
    const estimatedHeight = popoverRef.current?.offsetHeight || 490;

    let left = rect.left;
    if (left + popoverWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - popoverWidth - margin);
    }
    if (left < margin) left = margin;

    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;

    let top = rect.bottom + 8;
    if (spaceBelow < estimatedHeight && spaceAbove > spaceBelow) {
      top = Math.max(margin, rect.top - estimatedHeight - 8);
    } else if (top + estimatedHeight > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - estimatedHeight - margin);
    }

    setPosition({
      position: 'fixed',
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      width: `${Math.round(popoverWidth)}px`,
      zIndex: 9999,
      visibility: 'visible',
    });
  }, [triggerRef]);

  useLayoutEffect(() => {
    if (!mounted) return;
    updatePosition();
    const handleResize = () => updatePosition();
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleResize, true);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleResize, true);
    };
  }, [mounted, updatePosition]);

  // Focus search on open
  useEffect(() => {
    if (mounted) {
      const t = window.setTimeout(() => searchRef.current?.focus(), 10);
      return () => window.clearTimeout(t);
    }
  }, [mounted]);

  // Close on outside click or Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose, triggerRef]);

  // Keyboard navigation across the 6-column icon grid
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const cols = 6;
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (iconsToRender.length === 0) return;

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHoveredIcon(null);
      setFocusedIdx((prev) => Math.min(iconsToRender.length - 1, prev + 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHoveredIcon(null);
      setFocusedIdx((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHoveredIcon(null);
      setFocusedIdx((prev) => Math.min(iconsToRender.length - 1, prev + cols));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHoveredIcon(null);
      setFocusedIdx((prev) => Math.max(0, prev - cols));
    } else if (e.key === 'Enter' && document.activeElement === searchRef.current) {
      const chosen = iconsToRender[focusedIdx];
      if (chosen) {
        e.preventDefault();
        handleSelectIcon(chosen.id);
      }
    }
  };

  // Scroll focused icon into view when navigating with keyboard
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const item = grid.querySelector(`[data-idx="${focusedIdx}"]`) as HTMLElement | null;
    if (item && typeof item.scrollIntoView === 'function') {
      item.scrollIntoView({ block: 'nearest' });
    }
  }, [focusedIdx]);

  if (!mounted) return null;

  const content = (
    <div
      ref={popoverRef}
      className="icon-popover"
      style={position}
      role="dialog"
      aria-label="Custom icon library picker"
      onKeyDown={handleKeyDown}
    >
      {/* Header with live enlarged preview */}
      <div className="icon-picker-hero">
        <div className="icon-picker-preview-box">
          {previewIcon && <HabitIcon name={previewIcon.id} size={42} variant={iconVariant} />}
        </div>
        <div className="icon-picker-preview-meta">
          <div className="icon-picker-preview-title-row">
            <span className="icon-picker-preview-title">{previewIcon?.title ?? 'Icon Library'}</span>
            {previewCategoryLabel && (
              <span className="icon-picker-preview-cat">{previewCategoryLabel}</span>
            )}
          </div>
          <p className="icon-picker-preview-keywords">
            {previewIcon ? previewIcon.keywords.slice(0, 4).join(' · ') : `${ALL_ICONS.length} custom icons`}
          </p>
        </div>
        <button
          type="button"
          className="icon-picker-close"
          onClick={onClose}
          title="Close picker (Esc)"
          aria-label="Close icon picker"
        >
          ×
        </button>
      </div>

      {/* Search input */}
      <div className="icon-search-container">
        <svg
          className="icon-search-icon"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          ref={searchRef}
          type="text"
          placeholder={`Search ${ALL_ICONS.length} custom icons (e.g. run, tea, coding)...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoComplete="off"
        />
        {search && (
          <button
            type="button"
            className="icon-search-clear"
            onClick={() => {
              setSearch('');
              searchRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </div>

      {/* Category pills with counts */}
      <div className="icon-categories" role="tablist" aria-label="Icon categories">
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === 'all'}
          className={`icon-category-chip${activeCategory === 'all' ? ' active' : ''}`}
          onClick={() => setActiveCategory('all')}
        >
          All <span className="icon-chip-count">{CATEGORY_COUNTS.all}</span>
        </button>
        {recentIcons.length > 0 && (
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'recent'}
            className={`icon-category-chip${activeCategory === 'recent' ? ' active' : ''}`}
            onClick={() => setActiveCategory('recent')}
          >
            Recent <span className="icon-chip-count">{recentIcons.length}</span>
          </button>
        )}
        {ICON_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={activeCategory === cat.id}
            className={`icon-category-chip${activeCategory === cat.id ? ' active' : ''}`}
            onClick={() => setActiveCategory(cat.id)}
            title={cat.label}
          >
            <HabitIcon name={cat.icon} size={16} variant="ink" />
            <span>{cat.shortLabel}</span>
            <span className="icon-chip-count">{CATEGORY_COUNTS[cat.id]}</span>
          </button>
        ))}
      </div>

      {/* Icon grid */}
      <div ref={gridRef} className="icon-list" role="listbox" aria-label="Icons">
        {iconsToRender.length === 0 ? (
          <div className="icon-no-results">
            {search ? (
              <>
                No icons matched <strong>"{search}"</strong>.{' '}
                {activeCategory !== 'all' && (
                  <button
                    type="button"
                    className="icon-reset-filter-link"
                    onClick={() => setActiveCategory('all')}
                  >
                    Search all {ALL_ICONS.length} icons
                  </button>
                )}
              </>
            ) : (
              'No recently used icons yet — pick one to get started!'
            )}
          </div>
        ) : (
          iconsToRender.map((item, idx) => {
            const isSelected = activeCanonical === item.id;
            const isFocused = idx === focusedIdx;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                data-idx={idx}
                aria-selected={isSelected}
                className={`icon-list-item${isSelected ? ' selected' : ''}${isFocused ? ' focused' : ''}`}
                title={`${item.title} — ${item.keywords.slice(0, 3).join(', ')}`}
                onMouseEnter={() => {
                  setHoveredIcon(item);
                  setFocusedIdx(idx);
                }}
                onMouseLeave={() => setHoveredIcon(null)}
                onClick={() => handleSelectIcon(item.id)}
              >
                <HabitIcon name={item.id} size={32} variant={iconVariant} />
                <span className="icon-list-item-label">{item.title}</span>
              </button>
            );
          })
        )}
      </div>

      {/* Footer: count + optional style switcher */}
      <div className="icon-picker-footer">
        <span className="icon-picker-count">
          {iconsToRender.length} {iconsToRender.length === 1 ? 'icon' : 'icons'}
          {search ? ` for "${search}"` : ''}
        </span>
        {onChangeVariant && (
          <div className="icon-variant-switch" role="group" aria-label="Icon style">
            {(['duotone', 'ink', 'bold'] as IconVariant[]).map((v) => (
              <button
                key={v}
                type="button"
                className={`icon-variant-btn${iconVariant === v ? ' active' : ''}`}
                onClick={() => onChangeVariant(v)}
                title={`Switch icon style to ${v}`}
              >
                {v === 'duotone' ? 'Duotone' : v === 'ink' ? 'Ink' : 'Bold'}
              </button>
            ))}
          </div>
        )}
        <span className="icon-picker-kbd">↑↓←→ · ↵</span>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
