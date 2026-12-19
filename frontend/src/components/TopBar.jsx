export default function TopBar({ user, sort, onSortChange, onLogoClick, onLoginClick, onLogout, onUsernameClick }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button type="button" className="brand" onClick={onLogoClick} aria-label="3W Social home">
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
        </nav>

        <div className="topbar-actions">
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
              <button type="button" className="btn btn-ghost btn-small" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-small" onClick={onLoginClick}>
              Log in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
