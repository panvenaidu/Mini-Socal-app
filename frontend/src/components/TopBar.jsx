function SunIcon() {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      className="icon"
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

export default function TopBar({
  user,
  sort,
  savedCount,
  theme,
  mobileSearchOpen,
  onSortChange,
  onLogoClick,
  onLoginClick,
  onLogout,
  onUsernameClick,
  onToggleTheme,
  onToggleMobileSearch,
}) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button
          type="button"
          className="brand"
          onClick={onLogoClick}
          aria-label="3W Social home"
        >
          <span className="brand-mark">3W</span>
          <span className="brand-name">Social</span>
        </button>

        <nav className="feed-tabs" aria-label="Feed">
          <button
            type="button"
            className={sort === 'foryou' ? 'tab active' : 'tab'}
            onClick={() => onSortChange('foryou')}
            aria-pressed={sort === 'foryou'}
          >
            For You
          </button>
          <button
            type="button"
            className={sort === 'latest' ? 'tab active' : 'tab'}
            onClick={() => onSortChange('latest')}
            aria-pressed={sort === 'latest'}
          >
            Latest
          </button>
          <button
            type="button"
            className={sort === 'saved' ? 'tab active' : 'tab'}
            onClick={() => onSortChange('saved')}
            aria-pressed={sort === 'saved'}
          >
            Saved
            {savedCount > 0 && <span className="tab-badge">{savedCount}</span>}
          </button>
        </nav>

        <div className="topbar-actions">
          <button
            type="button"
            className={
              mobileSearchOpen
                ? 'icon-btn mobile-search-btn active'
                : 'icon-btn mobile-search-btn'
            }
            onClick={onToggleMobileSearch}
            aria-label="Toggle search"
            aria-pressed={mobileSearchOpen}
            title="Search"
          >
            <SearchIcon />
          </button>

          <button
            type="button"
            className="icon-btn theme-btn"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>

          {user ? (
            <>
              <button
                type="button"
                className="user-pill"
                onClick={() => onUsernameClick(user.username)}
                title="Show my posts"
              >
                @{user.username}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={onLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-small"
              onClick={onLoginClick}
            >
              Log in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
