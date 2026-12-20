import { Avatar } from '../utils/avatar';
import {
  BookmarkIcon,
  BrandMark,
  ClockIcon,
  CompassIcon,
  LogOutIcon,
  MoonIcon,
  SearchIcon,
  SparkFeedIcon,
  SunIcon,
  UsersIcon,
} from './Icons';

export function MobileTopHeader({
  user,
  theme,
  searchOpen,
  onLogoClick,
  onToggleSearch,
  onToggleTheme,
  onLoginClick,
  onProfileClick,
  onLogout,
}) {
  return (
    <header className="mobile-header">
      <button
        type="button"
        className="mobile-brand"
        onClick={onLogoClick}
        aria-label="3W Social home"
      >
        <BrandMark size={26} />
        <span className="mobile-brand-text">3W Social</span>
      </button>

      <div className="mobile-header-actions">
        <button
          type="button"
          className={searchOpen ? 'icon-btn active' : 'icon-btn'}
          onClick={onToggleSearch}
          aria-label="Toggle search"
          aria-pressed={searchOpen}
        >
          <SearchIcon className="icon icon-sm" />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <SunIcon className="icon icon-sm" /> : <MoonIcon className="icon icon-sm" />}
        </button>

        {user ? (
          <div className="mobile-user-actions">
            <button
              type="button"
              className="mobile-avatar-btn"
              onClick={onProfileClick}
              aria-label={`Profile @${user.username}`}
              title={`@${user.username}`}
            >
              <Avatar username={user.username} src={user.avatar} size="avatar-xs" />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onLogout}
              aria-label="Log out"
              title="Log out"
            >
              <LogOutIcon className="icon icon-sm" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-ink btn-xs"
            onClick={onLoginClick}
          >
            Log in
          </button>
        )}
      </div>
    </header>
  );
}

export function MobileBottomNav({ sort, savedCount, onSortChange }) {
  return (
    <nav className="mobile-bottom-nav mobile-bottom-nav-5" aria-label="Mobile navigation">
      <button
        type="button"
        className={sort === 'foryou' ? 'bottom-tab active' : 'bottom-tab'}
        aria-current={sort === 'foryou' ? 'page' : undefined}
        onClick={() => onSortChange('foryou')}
      >
        <SparkFeedIcon active={sort === 'foryou'} />
        <span>For You</span>
      </button>

      <button
        type="button"
        className={sort === 'following' ? 'bottom-tab active' : 'bottom-tab'}
        aria-current={sort === 'following' ? 'page' : undefined}
        onClick={() => onSortChange('following')}
      >
        <UsersIcon active={sort === 'following'} />
        <span>Following</span>
      </button>

      <button
        type="button"
        className={sort === 'latest' ? 'bottom-tab active' : 'bottom-tab'}
        aria-current={sort === 'latest' ? 'page' : undefined}
        onClick={() => onSortChange('latest')}
      >
        <ClockIcon active={sort === 'latest'} />
        <span>Latest</span>
      </button>

      <button
        type="button"
        className={sort === 'discover' ? 'bottom-tab active' : 'bottom-tab'}
        aria-current={sort === 'discover' ? 'page' : undefined}
        onClick={() => onSortChange('discover')}
      >
        <CompassIcon active={sort === 'discover'} />
        <span>Discover</span>
      </button>

      <button
        type="button"
        className={sort === 'saved' ? 'bottom-tab active' : 'bottom-tab'}
        aria-current={sort === 'saved' ? 'page' : undefined}
        onClick={() => onSortChange('saved')}
      >
        <span className="bottom-tab-icon-wrap">
          <BookmarkIcon filled={sort === 'saved'} />
          {savedCount > 0 && <span className="bottom-tab-badge">{savedCount}</span>}
        </span>
        <span>Saved</span>
      </button>
    </nav>
  );
}
