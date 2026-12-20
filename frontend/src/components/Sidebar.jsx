import { Avatar } from '../utils/avatar';
import { CloseIcon, SearchIcon } from './Icons';

function engagementScore(author) {
  return (author.totalLikes || 0) * 2 + (author.totalComments || 0) * 3 + (author.postCount || 0);
}

export function DiscoverContent({
  searchInputRef,
  searchQuery,
  onSearchChange,
  trending,
  activeTag,
  activeAuthor,
  onTagClick,
  onAuthorClick,
  refreshing = false,
  compact = false,
  showSearchShortcut = true,
  hasUser = false,
}) {
  const tags = trending?.tags || [];
  const authors = trending?.authors || [];
  const stats = trending?.stats;
  const maxScore = authors.reduce((max, a) => Math.max(max, engagementScore(a)), 1);

  return (
    <div className={compact ? 'discover-panel discover-compact' : 'discover-panel'}>
      <div className="search-field">
        <SearchIcon className="icon icon-sm search-field-icon" />
        <input
          ref={searchInputRef}
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search posts, #tags, @users"
          aria-label="Search posts"
        />
        {searchQuery ? (
          <button
            type="button"
            className="search-field-clear"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
          >
            <CloseIcon className="icon icon-xs" />
          </button>
        ) : (
          showSearchShortcut && (
            <kbd className="kbd-key" aria-hidden="true">
              /
            </kbd>
          )
        )}
      </div>

      {authors.length > 0 && (
        <section className="rail-section" aria-labelledby={compact ? 'voices-mobile-h' : 'voices-desk-h'}>
          <div className="rail-section-head">
            <h2 id={compact ? 'voices-mobile-h' : 'voices-desk-h'} className="rail-section-title">
              Active voices
            </h2>
            <span className="rail-section-meta">Engagement</span>
          </div>
          <ol className="voice-list">
            {authors.map((a, index) => {
              const isActive =
                activeAuthor?.toLowerCase() === a.username.toLowerCase();
              const score = engagementScore(a);
              const pct = Math.max(8, Math.round((score / maxScore) * 100));
              return (
                <li key={a.username}>
                  <button
                    type="button"
                    className={isActive ? 'voice-row active' : 'voice-row'}
                    onClick={() => onAuthorClick(isActive ? null : a.username)}
                  >
                    <span className="voice-rank" aria-hidden="true">
                      {index + 1}
                    </span>
                    <Avatar username={a.username} src={a.avatar} size="avatar-sm" />
                    <span className="voice-info">
                      <span className="voice-top">
                        <span className="voice-handle">
                          {a.displayName || `@${a.username}`}
                        </span>
                        <span className="voice-likes">
                          {a.totalLikes} {a.totalLikes === 1 ? 'like' : 'likes'}
                        </span>
                      </span>
                      <span className="voice-sub">
                        {a.displayName ? `@${a.username} · ` : ''}
                        {a.postCount} {a.postCount === 1 ? 'post' : 'posts'} ·{' '}
                        {a.totalComments} {a.totalComments === 1 ? 'reply' : 'replies'}
                      </span>
                      <span className="voice-meter" aria-hidden="true">
                        <span
                          className="voice-meter-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section className="rail-section" aria-labelledby={compact ? 'topics-mobile-h' : 'topics-desk-h'}>
        <div className="rail-section-head">
          <h2 id={compact ? 'topics-mobile-h' : 'topics-desk-h'} className="rail-section-title">
            Topics
          </h2>
        </div>
        {tags.length > 0 ? (
          <ul className="topic-list">
            {tags.map(({ tag, count }) => {
              const isActive = activeTag?.toLowerCase() === tag.toLowerCase();
              return (
                <li key={tag}>
                  <button
                    type="button"
                    className={isActive ? 'topic-row active' : 'topic-row'}
                    onClick={() => onTagClick(isActive ? null : tag)}
                  >
                    <span className="topic-name">#{tag}</span>
                    <span className="topic-count">
                      {count} {count === 1 ? 'post' : 'posts'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rail-empty-note">
            No hashtags yet. Include <code>#topic</code> in a post to start one.
          </p>
        )}
      </section>

      {stats && stats.totalPosts > 0 && (
        <section className="rail-section rail-pulse" aria-label="Community activity">
          <div className="pulse-status">
            <span className={refreshing ? 'status-dot syncing' : 'status-dot'} aria-hidden="true" />
            <span>{refreshing ? 'Syncing feed…' : 'Live community'}</span>
          </div>
          <dl className="pulse-ledger">
            <div className="pulse-cell">
              <dd>{stats.totalPosts}</dd>
              <dt>Posts</dt>
            </div>
            <div className="pulse-cell">
              <dd>{stats.totalLikes}</dd>
              <dt>Likes</dt>
            </div>
            <div className="pulse-cell">
              <dd>{stats.totalComments}</dd>
              <dt>Comments</dt>
            </div>
          </dl>
        </section>
      )}

      {!compact && (
        <footer className="rail-colophon">
          <span>3W Social · React · Express · MongoDB</span>
          <span className="rail-shortcuts">
            <kbd className="kbd-key-inline">/</kbd> search
            {hasUser && (
              <>
                {' '}· <kbd className="kbd-key-inline">N</kbd> new post
              </>
            )}
          </span>
        </footer>
      )}
    </div>
  );
}

export default function Sidebar(props) {
  return (
    <aside className="discover-rail" aria-label="Discover">
      <div className="discover-rail-sticky">
        <DiscoverContent {...props} />
      </div>
    </aside>
  );
}
