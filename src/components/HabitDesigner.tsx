import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from '@tanstack/react-router';
import { Sidebar } from './Sidebar';
import { PreviewCanvas } from './PreviewCanvas';
import { templates } from '../lib/templates';
import { LucideIcon } from './LucideIcon';
import { SiteLogoIcon } from './SiteLogoIcon';
import { getGridDates } from '../lib/gridUtils';
import { canonicalIconId, ALL_ICONS } from '../icons/registry';
import type { IconVariant } from '../icons/types';

const STATE_LOCAL_STORAGE_KEY = 'habit_tracker_designer_state_v8';
const SIDEBAR_WIDTH_KEY = 'habit_tracker_sidebar_width';

export interface Habit {
  id: string;
  name: string;
  icon: string;
}

export interface DesignerConfig {
  periodMode: 'days' | 'month' | 'weeks' | 'range';
  month: number;
  year: number;
  startWeekDate: string;
  weeksCount: number;
  startDaysDate: string;
  daysCount: number;
  startRangeDate: string;
  endRangeDate: string;
  gridTitle: string;
  titleFont: 'outfit' | 'playfair' | 'abril';
  cellShape: 'square' | 'rounded' | 'circle';
  iconVariant: IconVariant;
  columnsPerRow: number;
  themePreset: string;
  pdfBgColor: string;
  pdfTextColor: string;
  showStartDateBox: boolean;
  showWeekdays: boolean;
  showDayNumbers: boolean;
  showNotesSection: boolean;
  showStatusLegend: boolean;
  pageSize: 'a4' | 'letter';
  pageOrientation: 'portrait' | 'landscape';
}

interface Snapshot {
  habits: Habit[];
  config: DesignerConfig;
}

interface ToastMessage {
  id: number;
  text: string;
  canUndo?: boolean;
}

interface HabitDesignerProps {
  templateSlug?: string;
}

function buildDefaultConfig(): DesignerConfig {
  const today = new Date();
  const nextMonthDate = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  const formatDateStr = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  const defaultStartDate = formatDateStr(nextMonthDate);
  const defaultEndRangeDate = formatDateStr(
    new Date(nextMonthDate.getFullYear(), nextMonthDate.getMonth() + 1, nextMonthDate.getDate())
  );

  return {
    periodMode: 'days',
    month: nextMonthDate.getMonth(),
    year: nextMonthDate.getFullYear(),
    startWeekDate: defaultStartDate,
    weeksCount: 4,
    startDaysDate: defaultStartDate,
    daysCount: 75,
    startRangeDate: defaultStartDate,
    endRangeDate: defaultEndRangeDate,
    gridTitle: 'Personal Habit Tracker',
    titleFont: 'outfit',
    cellShape: 'rounded',
    iconVariant: 'duotone',
    columnsPerRow: 25,
    themePreset: 'monochrome',
    pdfBgColor: '#dfbca0',
    pdfTextColor: '#0f2d59',
    showStartDateBox: true,
    showWeekdays: true,
    showDayNumbers: true,
    showNotesSection: true,
    showStatusLegend: false,
    pageSize: 'a4',
    pageOrientation: 'portrait',
  };
}

const DEFAULT_HABITS: Habit[] = [
  { id: '1', name: 'Clean Diet', icon: 'apple-fruit' },
  { id: '2', name: 'Water (1 Gal)', icon: 'water-droplet' },
  { id: '3', name: 'Read 10 Pages', icon: 'open-book' },
  { id: '4', name: 'Workout (45m)', icon: 'dumbbell' },
  { id: '5', name: 'Sleep 8 Hours', icon: 'moon-stars' },
];

function getInitialState(templateSlug?: string): { habits: Habit[]; config: DesignerConfig } {
  const baseConfig = buildDefaultConfig();
  if (templateSlug && templates[templateSlug]) {
    const template = templates[templateSlug];
    return {
      habits: template.habits.map((h, index) => ({
        id: `tpl-${template.slug}-${index}`,
        name: h.name,
        icon: canonicalIconId(h.icon),
      })),
      config: {
        ...baseConfig,
        gridTitle: template.heading,
        themePreset: template.themePreset,
        periodMode: template.periodMode,
        daysCount: template.daysCount || baseConfig.daysCount,
        weeksCount: template.weeksCount || baseConfig.weeksCount,
      },
    };
  }
  return { habits: DEFAULT_HABITS, config: baseConfig };
}

export function HabitDesigner({ templateSlug }: HabitDesignerProps) {
  const initialState = useMemo(() => getInitialState(templateSlug), [templateSlug]);

  // Core state
  const [habits, setHabits] = useState<Habit[]>(initialState.habits);
  const [config, setConfig] = useState<DesignerConfig>(initialState.config);
  const [checkedCells, setCheckedCells] = useState<Map<string, boolean>>(new Map());
  const [isExporting, setIsExporting] = useState(false);
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit');
  const [pageCount, setPageCount] = useState(1);

  // Undo / Redo history
  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);

  // Toast notifications
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const exportPdfRef = useRef<(() => Promise<void>) | null>(null);

  const showToast = useCallback((text: string, canUndo = false) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, canUndo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  const pushHistory = useCallback(() => {
    setPast((prev) => [...prev.slice(-29), { habits, config }]);
    setFuture([]);
  }, [habits, config]);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((prevFuture) => [{ habits, config }, ...prevFuture.slice(0, 29)]);
      setHabits(previous.habits);
      setConfig(previous.config);
      showToast('Undid last change');
      return prevPast.slice(0, -1);
    });
  }, [habits, config, showToast]);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((prevPast) => [...prevPast.slice(-29), { habits, config }]);
      setHabits(next.habits);
      setConfig(next.config);
      showToast('Redid change');
      return prevFuture.slice(1);
    });
  }, [habits, config, showToast]);

  // Global keyboard shortcuts for Undo/Redo
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isEditingText) return;

      const isMod = e.metaKey || e.ctrlKey;
      if (isMod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (past.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      } else if (
        (isMod && e.key.toLowerCase() === 'z' && e.shiftKey) ||
        (isMod && e.key.toLowerCase() === 'y')
      ) {
        if (future.length > 0) {
          e.preventDefault();
          handleRedo();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [past.length, future.length, handleUndo, handleRedo]);

  // 1. Initial State Loading (localStorage or Template prefill)
  useEffect(() => {
    if (templateSlug && templates[templateSlug]) {
      const template = templates[templateSlug];
      const templateHabits = template.habits.map((h, index) => ({
        id: `${Date.now()}-${index}`,
        name: h.name,
        icon: canonicalIconId(h.icon),
      }));

      setHabits(templateHabits);
      setConfig((prev) => ({
        ...prev,
        gridTitle: template.heading,
        themePreset: template.themePreset,
        periodMode: template.periodMode,
        daysCount: template.daysCount || prev.daysCount,
        weeksCount: template.weeksCount || prev.weeksCount,
      }));
      setCheckedCells(new Map());
      setPast([]);
      setFuture([]);
      showToast(`Loaded "${template.heading}"`);
    } else {
      const saved = localStorage.getItem(STATE_LOCAL_STORAGE_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.habits && Array.isArray(parsed.habits)) {
            setHabits(
              parsed.habits.map((h: Habit) => ({
                ...h,
                icon: canonicalIconId(h.icon),
              }))
            );
          }
          if (parsed.config) {
            setConfig((prev) => ({ ...prev, ...parsed.config }));
          }
        } catch (e) {
          console.error('Failed parsing saved state', e);
        }
      }
    }
  }, [templateSlug, showToast]);

  // 2. Autosave State to Local Storage
  useEffect(() => {
    if (!templateSlug) {
      localStorage.setItem(STATE_LOCAL_STORAGE_KEY, JSON.stringify({ habits, config }));
    }
  }, [habits, config, templateSlug]);

  // Handlers with undo tracking
  const handleConfigChange = useCallback(
    (newConfig: DesignerConfig) => {
      pushHistory();
      setConfig(newConfig);
    },
    [pushHistory]
  );

  const handleCellClick = useCallback((habitId: string, dateString: string) => {
    const key = `${habitId}-${dateString}`;
    setCheckedCells((prev) => {
      const next = new Map(prev);
      if (next.get(key) === true) {
        next.delete(key);
      } else {
        next.set(key, true);
      }
      return next;
    });
  }, []);

  const handleAddHabit = useCallback(
    (name: string, icon: string) => {
      pushHistory();
      const newHabit: Habit = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        icon: canonicalIconId(icon),
      };
      setHabits((prev) => [...prev, newHabit]);
      showToast(`Added "${name}"`, true);
    },
    [pushHistory, showToast]
  );

  const handleDeleteHabit = useCallback(
    (id: string) => {
      const target = habits.find((h) => h.id === id);
      pushHistory();
      setHabits((prev) => prev.filter((h) => h.id !== id));
      setCheckedCells((prev) => {
        const next = new Map(prev);
        for (const key of next.keys()) {
          if (key.startsWith(`${id}-`)) next.delete(key);
        }
        return next;
      });
      if (target) showToast(`Removed "${target.name}"`, true);
    },
    [habits, pushHistory, showToast]
  );

  const handleDuplicateHabit = useCallback(
    (id: string) => {
      const idx = habits.findIndex((h) => h.id === id);
      if (idx === -1) return;
      const source = habits[idx];
      pushHistory();
      const copy: Habit = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${source.name} (copy)`,
        icon: source.icon,
      };
      setHabits((prev) => [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]);
      showToast(`Duplicated "${source.name}"`, true);
    },
    [habits, pushHistory, showToast]
  );

  const handleClearHabits = useCallback(() => {
    if (habits.length === 0) return;
    pushHistory();
    setHabits([]);
    setCheckedCells(new Map());
    showToast('Cleared all habits', true);
  }, [habits.length, pushHistory, showToast]);

  const handleReorder = useCallback(
    (newHabits: Habit[]) => {
      pushHistory();
      setHabits(newHabits);
    },
    [pushHistory]
  );

  const handleEditHabitName = useCallback(
    (id: string, newName: string) => {
      pushHistory();
      setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, name: newName } : h)));
    },
    [pushHistory]
  );

  const handleEditHabitIcon = useCallback(
    (id: string, newIcon: string) => {
      pushHistory();
      setHabits((prev) =>
        prev.map((h) => (h.id === id ? { ...h, icon: canonicalIconId(newIcon) } : h))
      );
    },
    [pushHistory]
  );

  // Sample fill / clear checks for fun live previewing
  const gridDates = useMemo(() => getGridDates(config), [config]);
  const totalCells = habits.length * gridDates.length;
  const checkedCount = checkedCells.size;
  const percentage = totalCells > 0 ? Math.round((checkedCount / totalCells) * 100) : 0;

  const handleToggleSampleFill = () => {
    if (checkedCells.size > 0) {
      setCheckedCells(new Map());
      showToast('Cleared preview checkmarks');
      return;
    }
    const next = new Map<string, boolean>();
    const sampleDays = Math.min(gridDates.length, 10);
    habits.forEach((h, hi) => {
      for (let i = 0; i < sampleDays; i++) {
        // Organic realistic streak pattern
        if ((i + hi * 2) % 5 !== 4) {
          next.set(`${h.id}-${gridDates[i].dateString}`, true);
        }
      }
    });
    setCheckedCells(next);
    showToast('Filled sample streak preview!');
  };

  // Sidebar width resizing state
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(SIDEBAR_WIDTH_KEY) : null;
    return saved ? Math.min(Math.max(parseInt(saved, 10) || 400, 320), 620) : 400;
  });
  const [isResizing, setIsResizing] = useState<boolean>(false);

  const startResizing = (mouseDownEvent: React.MouseEvent) => {
    mouseDownEvent.preventDefault();
    setIsResizing(true);
    const startX = mouseDownEvent.clientX;
    const startWidth = sidebarWidth;

    const onMouseMove = (mouseMoveEvent: MouseEvent) => {
      const newWidth = Math.min(Math.max(startWidth + (mouseMoveEvent.clientX - startX), 320), 620);
      setSidebarWidth(newWidth);
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(newWidth));
    };

    const onMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const handleExport = () => {
    if (exportPdfRef.current) {
      exportPdfRef.current();
    }
  };

  const zoomPercent = zoomMode === 'fit' ? 'Fit' : `${Math.round(zoomMode * 100)}%`;

  const stepZoom = (delta: number) => {
    setZoomMode((prev) => {
      const base = prev === 'fit' ? 0.85 : prev;
      return Math.round(Math.min(1.5, Math.max(0.45, base + delta)) * 100) / 100;
    });
  };

  return (
    <div className={`app-container${isResizing ? ' resizing-active' : ''}`}>
      <Sidebar
        width={sidebarWidth}
        habits={habits}
        config={config}
        onChangeConfig={handleConfigChange}
        onAddHabit={handleAddHabit}
        onDeleteHabit={handleDeleteHabit}
        onDuplicateHabit={handleDuplicateHabit}
        onClearHabits={handleClearHabits}
        onReorder={handleReorder}
        onEditHabitName={handleEditHabitName}
        onEditHabitIcon={handleEditHabitIcon}
        onExportPdf={handleExport}
        isExporting={isExporting}
      />

      <div
        className={`sidebar-resizer${isResizing ? ' resizing' : ''}`}
        onMouseDown={startResizing}
        title="Drag to resize sidebar"
      />

      <div className="workspace-main">
        <header className="preview-header">
          <div className="preview-header-left">
            <SiteLogoIcon size={28} className="preview-header-site-icon" />
            <div className="preview-header-info">
              <div className="preview-title-row">
                <h2>Live Preview Studio</h2>
                <span className="studio-meta-pill">
                  {config.pageSize.toUpperCase()} {config.pageOrientation === 'portrait' ? 'Portrait' : 'Landscape'} · {pageCount} {pageCount === 1 ? 'page' : 'pages'} · {gridDates.length}d
                </span>
              </div>
              <div className="preview-progress-row">
                <div className="preview-progress-track" aria-hidden="true">
                  <div
                    className="preview-progress-fill"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="preview-progress-text">
                  <strong>{percentage}%</strong> ({checkedCount}/{totalCells})
                </span>
              </div>
            </div>
          </div>

          <div className="preview-header-actions">
            {/* Undo / Redo */}
            <div className="toolbar-group" role="group" aria-label="History controls">
              <button
                type="button"
                className="toolbar-icon-btn"
                onClick={handleUndo}
                disabled={past.length === 0}
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
              >
                <LucideIcon name="Undo2" size={14} />
              </button>
              <button
                type="button"
                className="toolbar-icon-btn"
                onClick={handleRedo}
                disabled={future.length === 0}
                title="Redo (Ctrl+Shift+Z)"
                aria-label="Redo"
              >
                <LucideIcon name="Redo2" size={14} />
              </button>
            </div>

            {/* Zoom controls */}
            <div className="toolbar-group" role="group" aria-label="Zoom controls">
              <button
                type="button"
                className="toolbar-icon-btn"
                onClick={() => stepZoom(-0.15)}
                title="Zoom out"
                aria-label="Zoom out"
              >
                <LucideIcon name="Minus" size={13} />
              </button>
              <button
                type="button"
                className={`toolbar-zoom-label${zoomMode === 'fit' ? ' active' : ''}`}
                onClick={() => setZoomMode(zoomMode === 'fit' ? 1 : 'fit')}
                title="Toggle Fit / 100%"
              >
                {zoomPercent}
              </button>
              <button
                type="button"
                className="toolbar-icon-btn"
                onClick={() => stepZoom(0.15)}
                title="Zoom in"
                aria-label="Zoom in"
              >
                <LucideIcon name="Plus" size={13} />
              </button>
            </div>

            {/* Sample fill button */}
            <button
              type="button"
              className={`toolbar-pill-btn${checkedCells.size > 0 ? ' active' : ''}`}
              onClick={handleToggleSampleFill}
              title={checkedCells.size > 0 ? 'Clear preview checkmarks' : 'Preview with a sample streak'}
            >
              <LucideIcon name={checkedCells.size > 0 ? 'Eraser' : 'Wand2'} size={13} />
              <span>{checkedCells.size > 0 ? 'Clear' : 'Test Fill'}</span>
            </button>

            <Link
              to="/templates"
              className="browse-templates-btn"
              title={`Browse 18 templates & ${ALL_ICONS.length} custom icons`}
            >
              <LucideIcon name="LayoutGrid" size={14} />
              <span>Templates</span>
            </Link>
          </div>
        </header>

        <PreviewCanvas
          habits={habits}
          config={config}
          checkedCells={checkedCells}
          onCellClick={handleCellClick}
          exportPdfRef={exportPdfRef}
          isExporting={isExporting}
          setIsExporting={setIsExporting}
          zoomMode={zoomMode}
          onPageCountChange={setPageCount}
          onExportSuccess={() => showToast('PDF exported successfully!')}
        />
      </div>

      {/* Tactile Toast Notification */}
      {toast && (
        <div key={toast.id} className="studio-toast" role="status" aria-live="polite">
          <span>{toast.text}</span>
          {toast.canUndo && past.length > 0 && (
            <button
              type="button"
              className="studio-toast-undo"
              onClick={() => {
                handleUndo();
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
