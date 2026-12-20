const TOKEN_REGEX =
  /(https:\/\/[^\s<>()]+|#[A-Za-z0-9_]{1,40}|@[A-Za-z0-9_.]{2,30})/g;

function trimTrailingPunctuation(url) {
  const match = url.match(/^(.*?)([.,!?;:)\]]+)?$/);
  return { clean: match[1], trailing: match[2] || '' };
}

/**
 * Safely render plain text with interactive #hashtags, @mentions, and https:// links.
 * Never uses dangerouslySetInnerHTML.
 */
export function renderRichText(text, { onTagClick, onAuthorClick } = {}) {
  if (!text) return null;
  const parts = [];
  let lastIndex = 0;
  let match;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(text)) !== null) {
    const start = match.index;
    const token = match[0];

    if (start > lastIndex) {
      parts.push(text.slice(lastIndex, start));
    }

    if (token.startsWith('https://')) {
      const { clean, trailing } = trimTrailingPunctuation(token);
      let label = clean.replace(/^https:\/\//, '');
      if (label.length > 42) label = `${label.slice(0, 41)}…`;
      parts.push(
        <a
          key={`url-${start}`}
          href={clean}
          target="_blank"
          rel="noopener noreferrer"
          className="rich-link"
          onClick={(e) => e.stopPropagation()}
        >
          {label}
        </a>,
      );
      if (trailing) parts.push(trailing);
    } else if (token.startsWith('#')) {
      const tag = token.slice(1);
      parts.push(
        <button
          key={`tag-${start}`}
          type="button"
          className="rich-token rich-tag"
          onClick={(e) => {
            e.stopPropagation();
            onTagClick?.(tag);
          }}
        >
          {token}
        </button>,
      );
    } else if (token.startsWith('@')) {
      const username = token.slice(1).replace(/\.+$/, '');
      const trailingDots = token.slice(1 + username.length);
      parts.push(
        <button
          key={`mention-${start}`}
          type="button"
          className="rich-token rich-mention"
          onClick={(e) => {
            e.stopPropagation();
            onAuthorClick?.(username);
          }}
        >
          @{username}
        </button>,
      );
      if (trailingDots) parts.push(trailingDots);
    }

    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}
