import { resolveIcon } from '../icons/registry';
import type { IconVariant } from '../icons/types';

interface HabitIconProps {
  name: string;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
  variant?: IconVariant;
  title?: string;
}

const FALLBACK_SVG = `<circle class="hg-fill" cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="11"/><path d="M12.5 12.8a3.5 3.5 0 1 1 5.5 2.9c-1.2.8-2 1.5-2 2.8"/><circle class="hg-solid" cx="16" cy="22.3" r="1.3"/>`;

export function HabitIcon({
  name,
  size = 18,
  className = '',
  style,
  variant = 'duotone',
  title,
}: HabitIconProps) {
  const def = resolveIcon(name);
  const svgMarkup = def?.svg ?? FALLBACK_SVG;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={variant === 'bold' ? 2.1 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`hg-icon hg-variant-${variant}${className ? ` ${className}` : ''}`}
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        flexShrink: 0,
        ...style,
      }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      data-icon-id={def?.id ?? name}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
}
