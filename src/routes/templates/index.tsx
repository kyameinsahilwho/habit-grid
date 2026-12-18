import { useState, useMemo } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { templates } from '../../lib/templates';
import { LucideIcon } from '../../components/LucideIcon';
import { HabitIcon } from '../../components/HabitIcon';
import { SiteLogoIcon } from '../../components/SiteLogoIcon';
import { TemplateCard } from '../../components/TemplateCard';
import { buildHead } from '../../lib/seo';
import { ALL_ICONS, ICON_CATEGORIES } from '../../icons/registry';

export const Route = createFileRoute('/templates/')({
  head: () =>
    buildHead({
      title: 'Habit Tracker Templates Gallery | Printable Habit PDFs',
      description:
        'Browse 18+ high-performance, print-ready habit tracker templates with 371 custom duotone icons. Instantly customize templates for 75 Hard, study habits, weight loss, and more.',
      path: '/templates',
      keywords: ['habit tracker templates', 'printable habit sheets', 'customizable habit grid templates'],
    }),
  component: TemplatesGallery,
});

const TEMPLATE_GROUPS = [
  { id: 'all', label: 'All', slugs: [] as string[] },
  { id: 'fitness', label: 'Fitness', slugs: ['75-hard', 'gym-bodybuilding', 'running-training', 'weight-loss'] },
  { id: 'wellness', label: 'Wellness & Mind', slugs: ['mental-health', 'yoga-mindfulness', 'sleep-better', 'sobriety', 'diabetes-management', 'new-mom'] },
  { id: 'focus', label: 'Focus & Study', slugs: ['study-habits', 'entrepreneur', 'writer-habits', 'reading-challenge', 'digital-detox'] },
  { id: 'life', label: 'Daily Life', slugs: ['morning-routine', 'kids-habits', 'new-year-goals'] },
];

function TemplatesGallery() {
  const [search, setSearch] = useState('');
  const [activeGroup, setActiveGroup] = useState('all');

  const templateList = useMemo(() => Object.values(templates), []);

  const filteredTemplates = useMemo(() => {
    const group = TEMPLATE_GROUPS.find((g) => g.id === activeGroup);
    const q = search.trim().toLowerCase();

    return templateList.filter((tpl) => {
      if (group && group.id !== 'all' && !group.slugs.includes(tpl.slug)) {
        return false;
      }
      if (!q) return true;
      return (
        tpl.heading.toLowerCase().includes(q) ||
        tpl.title.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.habits.some((h) => h.name.toLowerCase().includes(q))
      );
    });
  }, [templateList, activeGroup, search]);

  return (
    <div className="tpl-shell">
      <div className="tpl-inner">
        {/* Top Unified Header Navigation */}
        <nav className="tpl-nav">
          <Link to="/" className="tpl-nav-back">
            <LucideIcon name="ArrowLeft" size={14} />
            Back to Studio
          </Link>
          <Link to="/" className="tpl-nav-logo">
            <SiteLogoIcon size={26} />
            <span>HabitGrid</span>
          </Link>
        </nav>

        {/* Gallery Header */}
        <header className="tpl-gallery-header">
          <h1 className="tpl-gallery-title">Templates Gallery</h1>
          <p className="tpl-gallery-subtitle">
            {templateList.length} print-ready habit templates powered by{' '}
            <strong>{ALL_ICONS.length} custom duotone icons</strong> across{' '}
            {ICON_CATEGORIES.length} categories. Pick one, customize everything, and export a crisp PDF.
          </p>

          {/* Filter & Search Bar */}
          <div className="tpl-filter-bar">
            <div className="tpl-search-box">
              <LucideIcon name="Search" size={16} className="tpl-search-icon" />
              <input
                type="text"
                placeholder="Search templates or habits (e.g. run, sleep, study)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="icon-search-clear"
                  onClick={() => setSearch('')}
                  aria-label="Clear template search"
                >
                  ×
                </button>
              )}
            </div>
            <Link to="/" className="btn btn-primary" style={{ textDecoration: 'none' }}>
              <LucideIcon name="Plus" size={15} />
              Blank Sheet
            </Link>
          </div>

          <div className="tpl-filter-pills" role="tablist" aria-label="Template categories">
            {TEMPLATE_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={activeGroup === g.id}
                className={`tpl-filter-pill${activeGroup === g.id ? ' active' : ''}`}
                onClick={() => setActiveGroup(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>
        </header>

        {/* Template Cards Grid */}
        {filteredTemplates.length === 0 ? (
          <div className="tpl-empty-state">
            <HabitIcon name="magnifying-glass" size={40} />
            <p>No templates matched "{search}".</p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setSearch('');
                setActiveGroup('all');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="tpl-grid">
            {filteredTemplates.map((tpl) => (
              <TemplateCard key={tpl.slug} template={tpl} />
            ))}
          </div>
        )}

        {/* Custom Icon Library Spotlight */}
        <section className="tpl-icon-spotlight">
          <div className="tpl-icon-spotlight-header">
            <h2>{ALL_ICONS.length} Custom Hand-Crafted Icons</h2>
            <p>
              Every icon is individually drawn on a 32×32 duotone ink grid — crisp at 16px on print sheets
              and rich in the designer studio. Switch between <strong>Duotone</strong>,{' '}
              <strong>Ink</strong>, and <strong>Bold</strong> finishes anytime!
            </p>
          </div>
          <div className="tpl-icon-spotlight-grid">
            {ALL_ICONS.slice(0, 60).map((icon) => (
              <div key={icon.id} className="tpl-spotlight-icon" title={icon.title}>
                <HabitIcon name={icon.id} size={34} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
