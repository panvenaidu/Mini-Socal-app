const PALETTE = [
  '#1E293B', // slate
  '#2563EB', // taskplanet blue
  '#0F766E', // deep teal
  '#B45309', // warm amber
  '#BE123C', // rose
  '#15803D', // forest green
  '#4338CA', // cobalt
  '#9A3412', // terracotta
];

export function avatarColor(username) {
  const str = String(username || '?').trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

export function Avatar({ username, size = '' }) {
  const initial = (username || '?').trim().charAt(0).toUpperCase() || '?';
  return (
    <span
      className={`avatar ${size}`}
      style={{ backgroundColor: avatarColor(username) }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
