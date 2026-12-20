import { Avatar } from '../utils/avatar';

function SearchIcon() {
  return (
    <svg
      className="icon search-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export default function Sidebar({
  searchInputRef,
  searchQuery,
  onSearchChange,
  trending,
  activeTag,
  activeAuthor,
  onTagClick,
  onAuthorClick,
}) {
  const tags = trending?.tags || [];
  const authors = trending?.authors || [];
  const stats = trending?.stats;

  return (
    <aside className="sidebar" aria-label="Discover">
      <div className="sidebar-sticky">
        <div className="search-box">
          <SearchIcon />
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
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              ×
            </button>
          ) : (
            <kbd className="kbd-hint" aria-hidden="true">
              /
            </kbd>
          )}
        </div>

        {tags.length > 0 && (
          <section className="card sidebar-card">
            <h2 className="sidebar-title">Trending topics</h2>
            <div className="tag-list">
              {tags.map(({ tag, count }) => {
                const isActive = activeTag?.toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    className={isActive ? 'tag-chip active' : 'tag-chip'}
                    onClick={() => onTagClick(isActive ? null : tag)}
                  >
                    <span>#{tag}</span>
                    <span className="tag-count">{count}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {authors.length > 0 && (
          <section className="card sidebar-card">
            <h2 className="sidebar-title">Top contributors</h2>
            <ul className="contributor-list">
              {authors.map((a) => {
                const isActive =
                  activeAuthor?.toLowerCase() === a.username.toLowerCase();
                return (
                  <li key={a.username}>
                    <button
                      type="button"
                      className={
                        isActive ? 'contributor-row active' : 'contributor-row'
                      }
                      onClick={() => onAuthorClick(isActive ? null : a.username)}
                    >
                      <Avatar username={a.username} size="avatar-small" />
                      <span className="contributor-meta">
                        <span className="contributor-name">@{a.username}</span>
                        <span className="contributor-sub">
                          {a.postCount} {a.postCount === 1 ? 'post' : 'posts'} ·{' '}
                          {a.totalLikes} {a.totalLikes === 1 ? 'like' : 'likes'}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {stats && stats.totalPosts > 0 && (
          <section className="card sidebar-card sidebar-stats">
            <div className="stat-item">
              <span className="stat-value">{stats.totalPosts}</span>
              <span className="stat-label">Posts</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.totalLikes}</span>
              <span className="stat-label">Likes</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.totalComments}</span>
              <span className="stat-label">Comments</span>
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
