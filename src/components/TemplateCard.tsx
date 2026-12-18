import { Link } from '@tanstack/react-router';
import type { HabitTemplate } from '../lib/templates';
import { themeColorPresets } from '../lib/gridUtils';
import { HabitIcon } from './HabitIcon';

interface TemplateCardProps {
  template: HabitTemplate;
}

export function TemplateCard({ template }: TemplateCardProps) {
  const isTape = template.slug.length % 2 === 0;
  const theme = themeColorPresets[template.themePreset] || themeColorPresets['monochrome'];
  const timeframeLabel =
    template.periodMode === 'days'
      ? `${template.daysCount ?? 30} days`
      : template.periodMode === 'weeks'
        ? `${template.weeksCount ?? 4} weeks`
        : template.periodMode;

  return (
    <div className="tpl-card">
      {isTape ? <div className="handdrawn-tape" /> : <div className="handdrawn-tack" />}
      <div>
        {/* Mini themed paper strip */}
        <div
          className="tpl-card-preview-strip"
          style={{
            backgroundColor: theme.bg,
            borderColor: theme.text,
            color: theme.text,
          }}
        >
          <div className="tpl-card-preview-icons">
            {template.habits.slice(0, 5).map((h, idx) => (
              <span
                key={idx}
                className="tpl-preview-icon-chip"
                style={{ borderColor: theme.text }}
              >
                <HabitIcon name={h.icon} size={16} />
              </span>
            ))}
          </div>
          <div className="tpl-card-preview-cells">
            {Array.from({ length: 7 }).map((_, i) => (
              <span
                key={i}
                className="tpl-mini-cell"
                style={{
                  borderColor: theme.text,
                  backgroundColor: i % 3 !== 2 ? theme.text : 'transparent',
                }}
              />
            ))}
          </div>
        </div>

        {/* Title + badge */}
        <div className="tpl-card-header">
          <h3 className="tpl-card-title">{template.heading}</h3>
          <span className="tpl-card-badge">{timeframeLabel}</span>
        </div>

        <p className="tpl-card-desc">{template.description}</p>

        {/* Habits preview */}
        <p className="tpl-card-habits-label">
          Habits Included ({template.habits.length})
        </p>
        <ul className="tpl-card-habits-list">
          {template.habits.slice(0, 4).map((h, i) => (
            <li key={i}>
              <HabitIcon name={h.icon} size={16} style={{ color: theme.text }} />
              <span>{h.name}</span>
            </li>
          ))}
          {template.habits.length > 4 && (
            <li className="tpl-card-habits-more">
              + {template.habits.length - 4} more habits...
            </li>
          )}
        </ul>
      </div>

      {/* Actions */}
      <div className="tpl-card-actions">
        <Link
          to="/"
          search={{ template: template.slug }}
          className="btn btn-primary"
          style={{ textDecoration: 'none' }}
        >
          Use Template
        </Link>
        <Link
          to={`/templates/${template.slug}` as any}
          className="btn btn-outline"
          style={{ textDecoration: 'none' }}
        >
          Details
        </Link>
      </div>
    </div>
  );
}
