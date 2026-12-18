import { useId } from 'react';

interface SiteLogoIconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function SiteLogoIcon({ size = 28, className, style }: SiteLogoIconProps) {
  const rawId = useId();
  const gradId = `hg-logo-grad-${rawId.replace(/:/g, '')}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        flexShrink: 0,
        ...style,
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ff4d4d" />
          <stop offset="55%" stopColor="#ff8833" />
          <stop offset="100%" stopColor="#ffd166" />
        </linearGradient>
      </defs>
      {/* Tactile rounded grid badge */}
      <rect x="3" y="3" width="30" height="30" rx="8" fill="#fff9c4" stroke="#2d2d2d" strokeWidth="2.6" />
      {/* Mini habit cells */}
      <rect x="7.5" y="7.5" width="6.2" height="6.2" rx="2" fill={`url(#${gradId})`} stroke="#2d2d2d" strokeWidth="1.8" />
      <rect x="14.9" y="7.5" width="6.2" height="6.2" rx="2" fill={`url(#${gradId})`} stroke="#2d2d2d" strokeWidth="1.8" />
      <rect x="22.3" y="7.5" width="6.2" height="6.2" rx="2" fill="#2b9348" stroke="#2d2d2d" strokeWidth="1.8" />

      <rect x="7.5" y="14.9" width="6.2" height="6.2" rx="2" fill={`url(#${gradId})`} stroke="#2d2d2d" strokeWidth="1.8" />
      <rect x="14.9" y="14.9" width="6.2" height="6.2" rx="2" fill="#2b9348" stroke="#2d2d2d" strokeWidth="1.8" />
      <rect x="22.3" y="14.9" width="6.2" height="6.2" rx="2" fill="#ffffff" stroke="#2d2d2d" strokeWidth="1.8" />

      <rect x="7.5" y="22.3" width="6.2" height="6.2" rx="2" fill="#ffffff" stroke="#2d2d2d" strokeWidth="1.8" />
      <rect x="14.9" y="22.3" width="6.2" height="6.2" rx="2" fill={`url(#${gradId})`} stroke="#2d2d2d" strokeWidth="1.8" />
      <rect x="22.3" y="22.3" width="6.2" height="6.2" rx="2" fill="#2b9348" stroke="#2d2d2d" strokeWidth="1.8" />

      {/* Crisp checkmark accent on top-right completed cell */}
      <path d="M23.8 10.6l1.1 1.1 2.2-2.2" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16.4 18l1.1 1.1 2.2-2.2" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M23.8 25.4l1.1 1.1 2.2-2.2" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
