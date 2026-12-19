interface FireStreakIconProps {
  active: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function FireStreakIcon({ active, size = 'sm' }: FireStreakIconProps) {
  const dims = size === 'lg' ? 'h-9 w-9' : size === 'md' ? 'h-5 w-5' : 'h-4 w-4';

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`${dims} shrink-0 ${active ? 'animate-flame-outer' : 'opacity-45'}`}
    >
      <defs>
        <linearGradient id="fire-outer-grad" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F97316" />
          <stop offset="55%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id="fire-inner-grad" x1="12" y1="9" x2="12" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>

      <path
        d="M12.4 2.2C12.4 2.2 17.5 6.4 17.5 11.4C17.5 12.6 17.1 13.7 16.5 14.6C17.4 13.8 18.1 12.4 18.2 10.9C19.6 12.5 20.2 14.5 19.7 16.7C18.9 19.9 15.8 22 12 22C7.8 22 4.5 18.9 4.5 14.8C4.5 11.4 6.7 8.9 8.7 7.1C8.3 8.7 8.8 10.1 9.8 10.9C9.4 7.7 10.6 4.7 12.4 2.2Z"
        fill={active ? 'url(#fire-outer-grad)' : '#737373'}
      />

      {active && (
        <path
          className="animate-flame-inner"
          d="M12.2 10.5C12.2 10.5 15 12.8 15 15.6C15 17.7 13.6 19.3 12 19.3C10.3 19.3 9 17.8 9 15.8C9 14.1 10 12.7 11.2 11.7C11.1 12.5 11.4 13.2 12 13.6C11.9 12.5 12 11.4 12.2 10.5Z"
          fill="url(#fire-inner-grad)"
        />
      )}
    </svg>
  );
}
