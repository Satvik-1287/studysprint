import { useId } from 'react';

interface WaterGlassProps {
  percent: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function WaterGlass({
  percent,
  size = 'md',
  showLabel = false,
}: WaterGlassProps) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const clipId = `glass-clip-${safeId}`;
  const waterGradId = `water-grad-${safeId}`;
  const glassShineId = `glass-shine-${safeId}`;

  const clamped = Math.min(100, Math.max(0, percent));
  // Interior coordinates: top y=10, bottom y=72 (height=62)
  const waterTopY = 72 - (clamped / 100) * 60;
  const isFull = clamped >= 100;

  const sizeClass =
    size === 'sm' ? 'h-9 w-7' : size === 'lg' ? 'h-24 w-20' : 'h-14 w-11';

  return (
    <div className="inline-flex flex-col items-center gap-1 select-none">
      <svg
        viewBox="0 0 64 82"
        className={`${sizeClass} drop-shadow-xs`}
        role="img"
        aria-label={`Weekly goal water glass ${Math.round(clamped)}% full`}
      >
        <defs>
          <clipPath id={clipId}>
            <polygon points="12,10 52,10 46,72 18,72" />
          </clipPath>
          <linearGradient id={waterGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isFull ? '#34D399' : '#38BDF8'} />
            <stop offset="60%" stopColor={isFull ? '#10B981' : '#0EA5E9'} />
            <stop offset="100%" stopColor={isFull ? '#059669' : '#0284C7'} />
          </linearGradient>
          <linearGradient id={glassShineId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,255,255,0.38)" />
            <stop offset="40%" stopColor="rgba(255,255,255,0.06)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
          </linearGradient>
        </defs>

        {/* Glass subtle inner fill */}
        <polygon
          points="12,10 52,10 46,72 18,72"
          className="fill-neutral-100/70 dark:fill-neutral-900/80"
        />

        {/* Animated Water clipped inside glass */}
        <g clipPath={`url(#${clipId})`}>
          {clamped > 0 && (
            <g
              style={{
                transform: `translateY(${waterTopY}px)`,
                transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Back wave */}
              <path
                className="animate-wave-2"
                d="M0 2 Q 16 -4 32 2 T 64 2 T 96 2 T 128 2 V 80 H 0 Z"
                fill={isFull ? 'rgba(16, 185, 129, 0.45)' : 'rgba(56, 189, 248, 0.45)'}
              />
              {/* Front wave */}
              <path
                className="animate-wave-1"
                d="M0 3 Q 16 9 32 3 T 64 3 T 96 3 T 128 3 V 80 H 0 Z"
                fill={`url(#${waterGradId})`}
              />

              {/* Rising micro-bubbles */}
              <circle cx="24" cy="24" r="1.6" fill="rgba(255,255,255,0.65)" className="animate-bubble-1" />
              <circle cx="38" cy="30" r="1.2" fill="rgba(255,255,255,0.55)" className="animate-bubble-2" />
              <circle cx="31" cy="36" r="1.4" fill="rgba(255,255,255,0.6)" className="animate-bubble-3" />
            </g>
          )}
        </g>

        {/* Glass reflection & ticks */}
        <polygon points="12,10 52,10 46,72 18,72" fill={`url(#${glassShineId})`} />
        <line x1="19" y1="26" x2="24" y2="26" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" />
        <line x1="20" y1="41" x2="26" y2="41" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" />
        <line x1="21" y1="56" x2="25" y2="56" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" />

        {/* Glass rim & outline */}
        <polygon
          points="10,8 54,8 47,74 17,74"
          fill="none"
          className="stroke-neutral-400/75 dark:stroke-neutral-600"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line
          x1="10"
          y1="8"
          x2="54"
          y2="8"
          className="stroke-neutral-500/80 dark:stroke-neutral-500"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>

      {showLabel && (
        <span className="font-tabular text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
          {Math.round(clamped)}%
        </span>
      )}
    </div>
  );
}
