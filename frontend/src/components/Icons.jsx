// Unified geometric SVG icon set (24x24 grid, consistent 1.75px stroke).

export function BrandMark({ size = 34, className = '' }) {
  return (
    <svg
      className={`brand-emblem ${className}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="currentColor" />
      <path
        d="M16 42c4-14 14-20 32-20"
        stroke="var(--brand-glyph, #ffffff)"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d="M23 44c3-8 10-12 22-12"
        stroke="var(--brand-glyph, #ffffff)"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
      <circle cx="39" cy="42" r="4.5" fill="var(--brand-glyph, #ffffff)" />
    </svg>
  );
}

function Svg({ children, className = 'icon', ...props }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function SparkFeedIcon({ active = false, className }) {
  return (
    <Svg className={className} strokeWidth={active ? '2.1' : '1.75'}>
      <path d="M12 3 14.3 9.7 21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3Z" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? '0.14' : '0'} />
    </Svg>
  );
}

export function ClockIcon({ active = false, className }) {
  return (
    <Svg className={className} strokeWidth={active ? '2.1' : '1.75'}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </Svg>
  );
}

export function BookmarkIcon({ filled = false, className }) {
  return (
    <Svg className={className} strokeWidth={filled ? '2' : '1.75'}>
      <path
        d="M6.5 4.5h11a1 1 0 0 1 1 1V20l-6.5-4-6.5 4V5.5a1 1 0 0 1 1-1Z"
        fill={filled ? 'currentColor' : 'none'}
      />
    </Svg>
  );
}

export function CompassIcon({ active = false, className }) {
  return (
    <Svg className={className} strokeWidth={active ? '2.1' : '1.75'}>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2Z" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? '0.16' : '0'} />
    </Svg>
  );
}

export function UserIcon({ active = false, className }) {
  return (
    <Svg className={className} strokeWidth={active ? '2.1' : '1.75'}>
      <circle cx="12" cy="8.25" r="3.75" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? '0.14' : '0'} />
      <path d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5" />
    </Svg>
  );
}

export function SearchIcon({ className }) {
  return (
    <Svg className={className}>
      <circle cx="11" cy="11" r="6.75" />
      <path d="m20 20-4.1-4.1" />
    </Svg>
  );
}

export function SunIcon({ className }) {
  return (
    <Svg className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2.5 12h2M19.5 12h2M6.35 17.65l-1.42 1.42M19.07 4.93l-1.42 1.42" />
    </Svg>
  );
}

export function MoonIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M20.4 14.3A8.5 8.5 0 1 1 9.7 3.6a6.75 6.75 0 0 0 10.7 10.7Z" />
    </Svg>
  );
}

export function PenIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M12 20h8.5" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </Svg>
  );
}

export function RefreshIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M20.5 12a8.5 8.5 0 1 1-2.5-6" />
      <path d="M20.5 4v5h-5" />
    </Svg>
  );
}

export function HeartIcon({ filled = false, large = false, className }) {
  return (
    <svg
      className={large ? 'icon-heart-pop' : className || 'icon'}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={large ? '1.2' : '1.75'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19.5 12.57 12 20l-7.5-7.43A5 5 0 1 1 12 6.01a5 5 0 1 1 7.5 6.56Z" />
    </svg>
  );
}

export function CommentIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M20.5 11.7c0 4.3-3.8 7.8-8.5 7.8a9.2 9.2 0 0 1-3.4-.65L3.5 20.5l1.35-4.3A7.5 7.5 0 0 1 3.5 11.7c0-4.3 3.8-7.7 8.5-7.7s8.5 3.4 8.5 7.7Z" />
    </Svg>
  );
}

export function ShareIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M4.5 13v6a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-6" />
      <path d="m16 7.5-4-4-4 4" />
      <path d="M12 3.5v11.5" />
    </Svg>
  );
}

export function CheckIcon({ className }) {
  return (
    <Svg className={className} strokeWidth="2.1">
      <path d="m4.5 12.5 5 5L19.5 7" />
    </Svg>
  );
}

export function MoreIcon({ className }) {
  return (
    <svg className={className || 'icon'} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5.5" cy="12" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="18.5" cy="12" r="1.75" />
    </svg>
  );
}

export function EditIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </Svg>
  );
}

export function TrashIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M4 6.5h16" />
      <path d="M9 6.5V4.8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1.7" />
      <path d="M6.5 6.5 7.4 19a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4l.9-12.5" />
    </Svg>
  );
}

export function ImageIcon({ className }) {
  return (
    <Svg className={className}>
      <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
      <circle cx="9" cy="9.2" r="1.5" />
      <path d="m20.5 15.2-4.6-4.6L6 20" />
    </Svg>
  );
}

export function LinkIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M10.2 13.8a4.5 4.5 0 0 0 6.4 0l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4l-1.4 1.4" />
      <path d="M13.8 10.2a4.5 4.5 0 0 0-6.4 0l-2.8 2.8a4.5 4.5 0 0 0 6.4 6.4l1.4-1.4" />
    </Svg>
  );
}

export function ArrowLeftIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M19 12H5.5" />
      <path d="m11 6.5-5.5 5.5L11 17.5" />
    </Svg>
  );
}

export function ArrowUpIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M12 19V5.5" />
      <path d="m6.5 11 5.5-5.5L17.5 11" />
    </Svg>
  );
}

export function CloseIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Svg>
  );
}

export function ExpandIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M15 4.5h4.5V9M9 19.5H4.5V15M19.5 4.5 14 10M4.5 19.5 10 14" />
    </Svg>
  );
}

export function EyeIcon({ off = false, className }) {
  if (off) {
    return (
      <Svg className={className}>
        <path d="M17.9 17.9A10 10 0 0 1 12 20c-6.8 0-10.5-8-10.5-8a18.2 18.2 0 0 1 4.6-5.7" />
        <path d="M9.9 4.3A9.5 9.5 0 0 1 12 4c6.8 0 10.5 8 10.5 8a18 18 0 0 1-2.1 3.2" />
        <path d="m3 3 18 18" />
      </Svg>
    );
  }
  return (
    <Svg className={className}>
      <path d="M1.5 12S5.2 4 12 4s10.5 8 10.5 8-3.7 8-10.5 8S1.5 12 1.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </Svg>
  );
}

export function LogOutIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M9.5 4.5h-4a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h4" />
      <path d="M15.5 16.5 20 12l-4.5-4.5" />
      <path d="M20 12H9.5" />
    </Svg>
  );
}

export function UsersIcon({ active = false, className }) {
  return (
    <Svg className={className} strokeWidth={active ? '2.1' : '1.75'}>
      <circle cx="9.2" cy="8.2" r="3.4" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? '0.14' : '0'} />
      <path d="M3.2 19c0-3 2.7-5 6-5s6 2 6 5" />
      <path d="M15.8 5.2a3 3 0 0 1 0 5.8" />
      <path d="M17.5 14.3c2 .6 3.5 2.2 3.5 4.7" />
    </Svg>
  );
}

export function MapPinIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M19 10.2c0 5-7 10.8-7 10.8S5 15.2 5 10.2a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.4" />
    </Svg>
  );
}

export function CalendarIcon({ className }) {
  return (
    <Svg className={className}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v3.5M16 3v3.5M3.5 9.5h17" />
    </Svg>
  );
}

export function CameraIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M4 8.5A2 2 0 0 1 6 6.5h2l1.4-2h5.2L16 6.5h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
      <circle cx="12" cy="12.75" r="3.25" />
    </Svg>
  );
}

export function GridIcon({ className }) {
  return (
    <Svg className={className}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" />
    </Svg>
  );
}

export function InfoIcon({ className }) {
  return (
    <Svg className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.2" />
      <circle cx="12" cy="7.6" r="0.7" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function UserPlusIcon({ className }) {
  return (
    <Svg className={className}>
      <circle cx="10" cy="8.2" r="3.5" />
      <path d="M3.5 19.2c0-3.1 2.9-5.2 6.5-5.2s6.5 2.1 6.5 5.2" />
      <path d="M19 8v6M16 11h6" />
    </Svg>
  );
}

export function UserCheckIcon({ className }) {
  return (
    <Svg className={className}>
      <circle cx="9.8" cy="8.2" r="3.5" />
      <path d="M3.2 19.2c0-3.1 2.9-5.2 6.6-5.2s6.6 2.1 6.6 5.2" />
      <path d="m16.2 11.2 1.8 1.8 3.6-3.8" />
    </Svg>
  );
}

export function ExternalIcon({ className }) {
  return (
    <Svg className={className}>
      <path d="M14 4.5h5.5V10" />
      <path d="M19.5 4.5 11 13" />
      <path d="M18.5 13.5v4.5a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2H11" />
    </Svg>
  );
}
