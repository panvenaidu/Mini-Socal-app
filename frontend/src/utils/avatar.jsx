import { useEffect, useState } from 'react';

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

// Quiet architectural cover tones matched to each handle (no generic neon gradients).
const COVER_TONES = [
  '#232320',
  '#452319',
  '#163332',
  '#3c2c16',
  '#3b1b24',
  '#1a3326',
  '#20264a',
  '#351e31',
];

function hashString(username) {
  const str = String(username || '?').trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function avatarColor(username) {
  return PALETTE[hashString(username) % PALETTE.length];
}

export function coverTone(username) {
  return COVER_TONES[hashString(username) % COVER_TONES.length];
}

export function Avatar({ username, src = '', size = '' }) {
  const [failedSrc, setFailedSrc] = useState('');
  const cleanSrc = typeof src === 'string' ? src.trim() : '';

  useEffect(() => {
    setFailedSrc('');
  }, [cleanSrc]);

  if (cleanSrc && failedSrc !== cleanSrc) {
    return (
      <span className={`avatar avatar-photo ${size}`.trim()}>
        <img
          src={cleanSrc}
          alt={username ? `@${username}` : 'Avatar'}
          onError={() => setFailedSrc(cleanSrc)}
        />
      </span>
    );
  }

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
