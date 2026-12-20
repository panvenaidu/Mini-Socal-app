// Calibrated editorial mineral palette (every hue passes >= 5.4:1 contrast with white ink).
const PALETTE = [
  '#2e2e2b', // charcoal
  '#c43614', // signal vermilion
  '#0f6e6b', // deep teal
  '#9a5b0c', // warm ochre
  '#a82442', // carmine
  '#1e6b43', // pine
  '#3b469c', // mineral indigo
  '#7a306c', // deep plum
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
      className={`avatar ${size}`.trim()}
      style={{ backgroundColor: avatarColor(username) }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
