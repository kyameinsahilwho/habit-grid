import { useState, useRef, useEffect } from 'react';
import Sortable from 'sortablejs';
import { LucideIcon } from './LucideIcon';
import { HabitIcon } from './HabitIcon';
import { IconPicker } from './IconPicker';
import { SiteLogoIcon } from './SiteLogoIcon';
import { ALL_ICONS, suggestIconForHabitName } from '../icons/registry';
import type { IconVariant } from '../icons/types';
import { themeColorPresets } from '../lib/gridUtils';
import type { DesignerConfig, Habit } from './HabitDesigner';

interface SidebarProps {
  habits: Habit[];
  config: DesignerConfig;
  onChangeConfig: (newConfig: DesignerConfig) => void;
  onAddHabit: (name: string, icon: string) => void;
  onDeleteHabit: (id: string) => void;
  onDuplicateHabit: (id: string) => void;
  onClearHabits: () => void;
  onReorder: (newHabits: Habit[]) => void;
  onEditHabitName: (id: string, newName: string) => void;
  onEditHabitIcon: (id: string, newIcon: string) => void;
  onExportPdf: () => void;
  isExporting: boolean;
  width?: number;
}

type SidebarTab = 'habits' | 'style' | 'sheet';

const QUICK_ADD_PRESETS = [
  { name: 'Drink 2L Water', icon: 'water-droplet' },
  { name: 'Walk 10k Steps', icon: 'footprints-trail' },
  { name: 'Meditate 10m', icon: 'lotus-meditation' },
  { name: 'Journal', icon: 'journal-pen' },
  { name: 'Stretch', icon: 'stretching' },
  { name: 'No Sugar', icon: 'no-sugar' },
];

const THEME_LABELS: Record<string, string> = {
  monochrome: 'Mono',
  'sand-navy': 'Sand',
  violet: 'Violet',
  emerald: 'Mint',
  sunset: 'Sunset',
  ocean: 'Ocean',
  lavender: 'Lavender',
};

const CUSTOM_PAIRINGS = [
  { label: 'Espresso', bg: '#f6efe7', text: '#3b2416' },
  { label: 'Matcha', bg: '#edf6ee', text: '#1d4d32' },
  { label: 'Midnight', bg: '#0f172a', text: '#e2e8f0' },
  { label: 'Rose', bg: '#fff1f2', text: '#9f1239' },
];

const DURATION_PRESETS = [7, 14, 21, 30, 60, 75, 100];

export function Sidebar({
  habits,
  config,
  onChangeConfig,
  onAddHabit,
  onDeleteHabit,
  onDuplicateHabit,
  onClearHabits,
  onReorder,
  onEditHabitName,
  onEditHabitIcon,
  onExportPdf,
  isExporting,
  width,
}: SidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('habits');
  const [newHabitName, setNewHabitName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('water-droplet');
  const [iconManuallyPicked, setIconManuallyPicked] = useState(false);
  const [activePickerId, setActivePickerId] = useState<string | null>(null); // 'new' or habitId

  const habitListRef = useRef<HTMLDivElement>(null);
  const iconTriggerRef = useRef<HTMLButtonElement>(null);
  const habitIconRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Setup SortableJS for drag-and-drop reordering
  useEffect(() => {
    if (activeTab !== 'habits' || !habitListRef.current) return;
    const sortable = new Sortable(habitListRef.current, {
      handle: '.drag-handle',
      animation: 160,
      ghostClass: 'habit-item-drag-fallback',
      onEnd: () => {
        if (!habitListRef.current) return;
        const reorderedIds = Array.from(habitListRef.current.children).map(
          (item) => (item as HTMLElement).dataset.id
        );
        const newHabits = reorderedIds
          .map((id) => habits.find((h) => h.id === id))
          .filter((h): h is Habit => Boolean(h));
        if (newHabits.length === habits.length) {
          onReorder(newHabits);
        }
      },
    });
    return () => {
      sortable.destroy();
    };
  }, [habits, onReorder, activeTab]);

  // Smart icon suggestion as user types habit name
  const handleNewNameChange = (value: string) => {
    setNewHabitName(value);
    if (!iconManuallyPicked) {
      const suggested = suggestIconForHabitName(value);
      if (suggested) setSelectedIcon(suggested);
    }
  };

  const handleAddClick = () => {
    if (!newHabitName.trim()) return;
    onAddHabit(newHabitName.trim(), selectedIcon);
    setNewHabitName('');
    setIconManuallyPicked(false);
  };

  const handleConfigChange = <K extends keyof DesignerConfig>(key: K, value: DesignerConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const currentIconVariant: IconVariant = config.iconVariant || 'duotone';

  return (
    <aside
      className="sidebar"
      style={width ? { width: `${width}px`, minWidth: `${width}px` } : undefined}
    >
      <header className="sidebar-header">
        <div className="sidebar-brand-row">
          <div className="logo">
            <SiteLogoIcon size={32} className="logo-svg-icon" />
            <div>
              <h1>
                Habit<span>Grid</span>
              </h1>
              <p className="tagline">Print-ready studio · {ALL_ICONS.length} custom icons</p>
            </div>
          </div>
        </div>

        {/* Crisp Segmented Studio Tabs */}
        <nav className="sidebar-tabs" role="tablist" aria-label="Designer sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'habits'}
            className={`sidebar-tab${activeTab === 'habits' ? ' active' : ''}`}
            onClick={() => setActiveTab('habits')}
          >
            <LucideIcon name="ListChecks" size={14} />
            <span>Habits</span>
            <span className="sidebar-tab-count">{habits.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'style'}
            className={`sidebar-tab${activeTab === 'style' ? ' active' : ''}`}
            onClick={() => setActiveTab('style')}
          >
            <LucideIcon name="Palette" size={14} />
            <span>Style</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sheet'}
            className={`sidebar-tab${activeTab === 'sheet' ? ' active' : ''}`}
            onClick={() => setActiveTab('sheet')}
          >
            <LucideIcon name="Sliders" size={14} />
            <span>Sheet</span>
          </button>
        </nav>
      </header>

      <div className="sidebar-scroll">
        {/* ═══ TAB 1: HABITS ═══ */}
        {activeTab === 'habits' && (
          <>
            <div className="settings-section">
              <div className="section-title-row">
                <h2 className="section-title">
                  <LucideIcon name="Sparkles" size={15} className="section-title-icon" />
                  Add a Habit
                </h2>
                <span className="section-hint">Auto-picks icon!</span>
              </div>

              <div className="add-habit-form">
                <div className="input-group">
                  <button
                    type="button"
                    ref={iconTriggerRef}
                    className="picker-btn"
                    onClick={() => setActivePickerId(activePickerId === 'new' ? null : 'new')}
                    title="Choose from 371 custom icons"
                    aria-label="Choose habit icon"
                  >
                    <HabitIcon name={selectedIcon} size={21} variant={currentIconVariant} />
                  </button>
                  <input
                    type="text"
                    placeholder="Drink water, Run 5k, Read..."
                    maxLength={40}
                    value={newHabitName}
                    onChange={(e) => handleNewNameChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddClick();
                    }}
                  />
                  {newHabitName && (
                    <span className="char-counter">{newHabitName.length}/40</span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAddClick}
                  disabled={!newHabitName.trim()}
                >
                  <LucideIcon name="Plus" size={16} /> Add Habit
                </button>
              </div>

              {/* Quick-add preset chips */}
              <div className="quick-add-row">
                <span className="quick-add-label">Quick add:</span>
                <div className="quick-add-chips">
                  {QUICK_ADD_PRESETS.filter(
                    (p) => !habits.some((h) => h.name.toLowerCase() === p.name.toLowerCase())
                  ).map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      className="quick-add-chip"
                      onClick={() => onAddHabit(preset.name, preset.icon)}
                    >
                      <HabitIcon name={preset.icon} size={13} variant={currentIconVariant} />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="settings-section">
              <div className="section-title-row">
                <h2 className="section-title">
                  Your Habits <span className="badge">{habits.length}</span>
                </h2>
                {habits.length > 0 && (
                  <button
                    type="button"
                    className="text-action-btn"
                    onClick={onClearHabits}
                    title="Clear all habits (can undo)"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div ref={habitListRef} className="habit-list">
                {habits.length === 0 ? (
                  <div className="empty-habits-box">
                    <HabitIcon name="sprout-grow" size={38} variant={currentIconVariant} />
                    <p>Your sheet is blank — add a habit above or click a quick-add chip!</p>
                  </div>
                ) : (
                  habits.map((habit) => (
                    <div key={habit.id} className="habit-item" data-id={habit.id}>
                      <div className="habit-item-info">
                        <span className="drag-handle" title="Drag to reorder">
                          ⋮⋮
                        </span>
                        <button
                          type="button"
                          ref={(el) => {
                            habitIconRefs.current[habit.id] = el;
                          }}
                          className="habit-item-emoji"
                          title="Click to change icon"
                          onClick={() =>
                            setActivePickerId(activePickerId === habit.id ? null : habit.id)
                          }
                        >
                          <HabitIcon name={habit.icon} size={19} variant={currentIconVariant} />
                        </button>
                        <span
                          className="habit-item-name"
                          contentEditable
                          suppressContentEditableWarning
                          spellCheck={false}
                          title="Click to rename"
                          onBlur={(e) => {
                            const val = e.currentTarget.innerText.trim();
                            if (val && val !== habit.name) {
                              onEditHabitName(habit.id, val);
                            } else {
                              e.currentTarget.innerText = habit.name;
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.currentTarget.blur();
                            }
                          }}
                        >
                          {habit.name}
                        </span>
                      </div>
                      <div className="habit-item-actions">
                        <button
                          type="button"
                          className="habit-action-btn"
                          title="Duplicate habit"
                          aria-label={`Duplicate ${habit.name}`}
                          onClick={() => onDuplicateHabit(habit.id)}
                        >
                          <LucideIcon name="Copy" size={13} />
                        </button>
                        <button
                          type="button"
                          className="delete-habit-btn"
                          title="Delete habit"
                          aria-label={`Delete ${habit.name}`}
                          onClick={() => onDeleteHabit(habit.id)}
                        >
                          <LucideIcon name="X" size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {habits.length > 1 && (
                <p className="drag-hint">Drag ⋮⋮ to reorder · Click any icon to browse {ALL_ICONS.length} custom icons</p>
              )}
            </div>
          </>
        )}

        {/* ═══ TAB 2: STYLE ═══ */}
        {activeTab === 'style' && (
          <>
            <div className="settings-section">
              <h2 className="section-title">
                <LucideIcon name="Type" size={15} className="section-title-icon" />
                Title & Typography
              </h2>

              <div className="form-group">
                <label htmlFor="grid-title">Tracker Title</label>
                <input
                  type="text"
                  id="grid-title"
                  value={config.gridTitle}
                  onChange={(e) => handleConfigChange('gridTitle', e.target.value)}
                  placeholder="e.g., 75 HARD, June Tracker..."
                />
              </div>

              <div className="form-group">
                <label>Title Font</label>
                <div className="option-card-grid cols-3">
                  {(
                    [
                      { id: 'outfit', label: 'Outfit', sample: 'Aa', font: "'Outfit', sans-serif" },
                      { id: 'playfair', label: 'Playfair', sample: 'Aa', font: "'Playfair Display', serif" },
                      { id: 'abril', label: 'Abril', sample: 'Aa', font: "'Abril Fatface', serif" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`option-card${config.titleFont === f.id ? ' active' : ''}`}
                      onClick={() => handleConfigChange('titleFont', f.id)}
                    >
                      <span className="option-card-sample" style={{ fontFamily: f.font }}>
                        {f.sample}
                      </span>
                      <span className="option-card-label">{f.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="settings-section">
              <h2 className="section-title">
                <LucideIcon name="Palette" size={15} className="section-title-icon" />
                Color Theme
              </h2>

              <div className="theme-swatch-grid">
                {Object.entries(themeColorPresets).map(([key, colors]) => (
                  <button
                    key={key}
                    type="button"
                    className={`theme-swatch-btn${config.themePreset === key ? ' active' : ''}`}
                    onClick={() => handleConfigChange('themePreset', key)}
                    title={THEME_LABELS[key] || key}
                  >
                    <span
                      className="theme-swatch-circle"
                      style={{
                        backgroundColor: colors.bg,
                        borderColor: colors.text,
                      }}
                    >
                      <span
                        className="theme-swatch-dot"
                        style={{ backgroundColor: colors.text }}
                      />
                    </span>
                    <span className="theme-swatch-label">{THEME_LABELS[key] || key}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className={`theme-swatch-btn${config.themePreset === 'custom' ? ' active' : ''}`}
                  onClick={() => handleConfigChange('themePreset', 'custom')}
                >
                  <span
                    className="theme-swatch-circle custom-swatch"
                    style={{
                      backgroundColor: config.pdfBgColor,
                      borderColor: config.pdfTextColor,
                    }}
                  >
                    <span
                      className="theme-swatch-dot"
                      style={{ backgroundColor: config.pdfTextColor }}
                    />
                  </span>
                  <span className="theme-swatch-label">Custom</span>
                </button>
              </div>

              {config.themePreset === 'custom' && (
                <div id="custom-palette-controls">
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="pdf-bg-color">Paper Color</label>
                      <div className="color-input-row">
                        <input
                          type="color"
                          id="pdf-bg-color"
                          value={config.pdfBgColor}
                          onChange={(e) => handleConfigChange('pdfBgColor', e.target.value)}
                        />
                        <span className="color-hex">{config.pdfBgColor}</span>
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="pdf-text-color">Ink Color</label>
                      <div className="color-input-row">
                        <input
                          type="color"
                          id="pdf-text-color"
                          value={config.pdfTextColor}
                          onChange={(e) => handleConfigChange('pdfTextColor', e.target.value)}
                        />
                        <span className="color-hex">{config.pdfTextColor}</span>
                      </div>
                    </div>
                  </div>
                  <div className="custom-pairings-row">
                    {CUSTOM_PAIRINGS.map((pair) => (
                      <button
                        key={pair.label}
                        type="button"
                        className="custom-pairing-chip"
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            pdfBgColor: pair.bg,
                            pdfTextColor: pair.text,
                          })
                        }
                      >
                        <span
                          className="pairing-dot"
                          style={{ background: pair.bg, borderColor: pair.text }}
                        />
                        {pair.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="settings-section">
              <h2 className="section-title">
                <LucideIcon name="Shapes" size={15} className="section-title-icon" />
                Cells & Custom Icons
              </h2>

              <div className="form-group">
                <label>Checkbox Shape</label>
                <div className="option-card-grid cols-3">
                  {(
                    [
                      { id: 'square', label: 'Square', radius: '0px' },
                      { id: 'rounded', label: 'Rounded', radius: '6px' },
                      { id: 'circle', label: 'Circle', radius: '50%' },
                    ] as const
                  ).map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      className={`option-card${config.cellShape === shape.id ? ' active' : ''}`}
                      onClick={() => handleConfigChange('cellShape', shape.id)}
                    >
                      <span
                        className="shape-preview-box"
                        style={{ borderRadius: shape.radius }}
                      />
                      <span className="option-card-label">{shape.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Icon Style (All {ALL_ICONS.length} Custom Icons)</label>
                <div className="option-card-grid cols-3">
                  {(
                    [
                      { id: 'duotone', label: 'Duotone', desc: 'Layered' },
                      { id: 'ink', label: 'Ink', desc: 'Print-saver' },
                      { id: 'bold', label: 'Bold', desc: 'Thick' },
                    ] as const
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`option-card${currentIconVariant === v.id ? ' active' : ''}`}
                      onClick={() => handleConfigChange('iconVariant', v.id)}
                    >
                      <HabitIcon name="flame-streak" size={22} variant={v.id} />
                      <span className="option-card-label">{v.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ═══ TAB 3: SHEET ═══ */}
        {activeTab === 'sheet' && (
          <>
            <div className="settings-section">
              <h2 className="section-title">
                <LucideIcon name="Calendar" size={15} className="section-title-icon" />
                Timeframe
              </h2>

              <div className="toggle-group">
                {(
                  [
                    { id: 'days', label: 'Days' },
                    { id: 'month', label: 'Month' },
                    { id: 'weeks', label: 'Weeks' },
                    { id: 'range', label: 'Range' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    className={`toggle-btn${config.periodMode === mode.id ? ' active' : ''}`}
                    onClick={() => handleConfigChange('periodMode', mode.id)}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {config.periodMode === 'month' && (
                <div className="subconfig-panel">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Month</label>
                      <select
                        value={config.month}
                        onChange={(e) => handleConfigChange('month', parseInt(e.target.value))}
                      >
                        {[
                          'January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December',
                        ].map((m, i) => (
                          <option key={m} value={i}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Year</label>
                      <input
                        type="number"
                        value={config.year}
                        onChange={(e) => handleConfigChange('year', parseInt(e.target.value) || 2026)}
                        min={2020}
                        max={2040}
                      />
                    </div>
                  </div>
                </div>
              )}

              {config.periodMode === 'weeks' && (
                <div className="subconfig-panel">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Start Date</label>
                      <input
                        type="date"
                        value={config.startWeekDate}
                        onChange={(e) => handleConfigChange('startWeekDate', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Weeks</label>
                      <input
                        type="number"
                        value={config.weeksCount}
                        onChange={(e) =>
                          handleConfigChange('weeksCount', Math.max(1, Math.min(20, parseInt(e.target.value) || 1)))
                        }
                        min={1}
                        max={20}
                      />
                    </div>
                  </div>
                </div>
              )}

              {config.periodMode === 'days' && (
                <div className="subconfig-panel">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Start Date</label>
                      <input
                        type="date"
                        value={config.startDaysDate}
                        onChange={(e) => handleConfigChange('startDaysDate', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Days</label>
                      <input
                        type="number"
                        value={config.daysCount}
                        onChange={(e) =>
                          handleConfigChange('daysCount', Math.max(5, Math.min(150, parseInt(e.target.value) || 30)))
                        }
                        min={5}
                        max={150}
                      />
                    </div>
                  </div>
                  <div className="duration-presets">
                    {DURATION_PRESETS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`duration-chip${config.daysCount === d ? ' active' : ''}`}
                        onClick={() => handleConfigChange('daysCount', d)}
                      >
                        {d}d
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {config.periodMode === 'range' && (
                <div className="subconfig-panel">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Start Date</label>
                      <input
                        type="date"
                        value={config.startRangeDate}
                        onChange={(e) => handleConfigChange('startRangeDate', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>End Date</label>
                      <input
                        type="date"
                        value={config.endRangeDate}
                        onChange={(e) => handleConfigChange('endRangeDate', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="columns-per-row">Row Split</label>
                <select
                  id="columns-per-row"
                  value={config.columnsPerRow}
                  onChange={(e) => handleConfigChange('columnsPerRow', parseInt(e.target.value))}
                >
                  <option value={0}>Continuous row (no split)</option>
                  <option value={10}>Split every 10 days</option>
                  <option value={15}>Split every 15 days</option>
                  <option value={25}>Split every 25 days</option>
                  <option value={31}>Split every 31 days</option>
                </select>
              </div>
            </div>

            <div className="settings-section">
              <h2 className="section-title">
                <LucideIcon name="LayoutTemplate" size={15} className="section-title-icon" />
                Sheet Elements
              </h2>
              <div className="checkbox-options">
                {(
                  [
                    { key: 'showStartDateBox', label: 'Start Date write-in box' },
                    { key: 'showWeekdays', label: 'Weekday letters (Su, Mo, Tu...)' },
                    { key: 'showDayNumbers', label: 'Day numbers' },
                    { key: 'showNotesSection', label: 'Notes & reflections area' },
                    { key: 'showStatusLegend', label: 'Habit icon legend on bottom' },
                  ] as const
                ).map((opt) => (
                  <label key={opt.key} className="checkbox-container">
                    {opt.label}
                    <input
                      type="checkbox"
                      checked={Boolean(config[opt.key])}
                      onChange={(e) => handleConfigChange(opt.key, e.target.checked)}
                    />
                    <span className="checkmark"></span>
                  </label>
                ))}
              </div>
            </div>

            <div className="settings-section">
              <h2 className="section-title">
                <LucideIcon name="FileText" size={15} className="section-title-icon" />
                Page Setup
              </h2>
              <div className="form-row">
                <div className="form-group">
                  <label>Paper Size</label>
                  <div className="toggle-group">
                    <button
                      type="button"
                      className={`toggle-btn${config.pageSize === 'a4' ? ' active' : ''}`}
                      onClick={() => handleConfigChange('pageSize', 'a4')}
                    >
                      A4
                    </button>
                    <button
                      type="button"
                      className={`toggle-btn${config.pageSize === 'letter' ? ' active' : ''}`}
                      onClick={() => handleConfigChange('pageSize', 'letter')}
                    >
                      Letter
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label>Orientation</label>
                  <div className="toggle-group">
                    <button
                      type="button"
                      className={`toggle-btn${config.pageOrientation === 'portrait' ? ' active' : ''}`}
                      onClick={() => handleConfigChange('pageOrientation', 'portrait')}
                    >
                      Portrait
                    </button>
                    <button
                      type="button"
                      className={`toggle-btn${config.pageOrientation === 'landscape' ? ' active' : ''}`}
                      onClick={() => handleConfigChange('pageOrientation', 'landscape')}
                    >
                      Wide
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="sidebar-actions">
        <button
          type="button"
          id="export-pdf-btn"
          className="btn btn-accent btn-large"
          onClick={onExportPdf}
          disabled={isExporting}
        >
          {isExporting ? (
            <>
              <LucideIcon name="Loader" size={17} style={{ animation: 'spin 1s linear infinite' }} />
              Generating Print PDF...
            </>
          ) : (
            <>
              <LucideIcon name="Download" size={17} /> Export Print-Ready PDF
            </>
          )}
        </button>
      </div>

      {activePickerId === 'new' && (
        <IconPicker
          selectedIcon={selectedIcon}
          iconVariant={currentIconVariant}
          onChangeVariant={(variant) => handleConfigChange('iconVariant', variant)}
          onSelect={(icon) => {
            setSelectedIcon(icon);
            setIconManuallyPicked(true);
          }}
          onClose={() => setActivePickerId(null)}
          triggerRef={iconTriggerRef}
        />
      )}

      {activePickerId && activePickerId !== 'new' && (
        <IconPicker
          selectedIcon={habits.find((h) => h.id === activePickerId)?.icon}
          iconVariant={currentIconVariant}
          onChangeVariant={(variant) => handleConfigChange('iconVariant', variant)}
          onSelect={(icon) => onEditHabitIcon(activePickerId, icon)}
          onClose={() => setActivePickerId(null)}
          triggerRef={{
            current: habitIconRefs.current[activePickerId] || null,
          }}
        />
      )}
    </aside>
  );
}
