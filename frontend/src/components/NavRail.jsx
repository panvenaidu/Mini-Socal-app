import { Avatar } from '../utils/avatar';
import {
  BookmarkIcon,
  BrandMark,
  ClockIcon,
  LogOutIcon,
  MoonIcon,
  PenIcon,
  SparkFeedIcon,
  SunIcon,
  UserIcon,
  UsersIcon,
} from './Icons';

export default function NavRail({
  user,
  sort,
  authorFilter,
  savedCount,
  theme,
  onSortChange,
  onLogoClick,
  onProfileClick,
  onNewPostClick,
  onLoginClick,
  onLogout,
  onToggleTheme,
}) {
  const isProfileActive =
    Boolean(user) &&
    sort !== 'saved' &&
    authorFilter?.toLowerCase() === user.username.toLowerCase();

  return (
    <aside className="nav-rail" aria-label="Primary navigation">
      <div className="nav-rail-inner">
        <div className="nav-rail-top">
          <button
            type="button"
            className="rail-brand"
            onClick={onLogoClick}
            aria-label="3W Social home"
          >
            <BrandMark size={32} />
            <span className="rail-brand-text">3W Social</span>
          </button>

          <nav className="rail-nav" aria-label="Feed views">
            <button
              type="button"
              className={
                sort === 'foryou' && !authorFilter
                  ? 'rail-link active'
                  : 'rail-link'
              }
              aria-current={sort === 'foryou' && !authorFilter ? 'page' : undefined}
              onClick={() => onSortChange('foryou')}
            >
              <SparkFeedIcon active={sort === 'foryou' && !authorFilter} />
              <span className="rail-label">For You</span>
            </button>

            <button
              type="button"
              className={
                sort === 'following' && !authorFilter
                  ? 'rail-link active'
                  : 'rail-link'
              }
              aria-current={sort === 'following' && !authorFilter ? 'page' : undefined}
              onClick={() => onSortChange('following')}
            >
              <UsersIcon active={sort === 'following' && !authorFilter} />
              <span className="rail-label">Following</span>
            </button>

            <button
              type="button"
              className={
                sort === 'latest' && !authorFilter
                  ? 'rail-link active'
                  : 'rail-link'
              }
              aria-current={sort === 'latest' && !authorFilter ? 'page' : undefined}
              onClick={() => onSortChange('latest')}
            >
              <ClockIcon active={sort === 'latest' && !authorFilter} />
              <span className="rail-label">Latest</span>
            </button>

            <button
              type="button"
              className={sort === 'saved' ? 'rail-link active' : 'rail-link'}
              aria-current={sort === 'saved' ? 'page' : undefined}
              onClick={() => onSortChange('saved')}
            >
              <BookmarkIcon filled={sort === 'saved'} />
              <span className="rail-label">Saved</span>
              {savedCount > 0 && <span className="rail-badge">{savedCount}</span>}
            </button>

            {user && (
              <button
                type="button"
                className={isProfileActive ? 'rail-link active' : 'rail-link'}
                aria-current={isProfileActive ? 'page' : undefined}
                onClick={onProfileClick}
              >
                <UserIcon active={isProfileActive} />
                <span className="rail-label">Profile</span>
              </button>
            )}
          </nav>

          <button
            type="button"
            className="btn btn-accent rail-compose-btn"
            onClick={onNewPostClick}
            title={user ? 'Write a new post (N)' : 'Log in to post'}
          >
            <PenIcon className="icon icon-sm" />
            <span className="rail-label">New post</span>
          </button>
        </div>

        <div className="nav-rail-bottom">
          <button
            type="button"
            className="rail-utility-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            <span className="rail-label">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>

          {user ? (
            <div className="rail-account">
              <button
                type="button"
                className="rail-account-main"
                onClick={onProfileClick}
                title={`View posts by @${user.username}`}
              >
                <Avatar username={user.username} src={user.avatar} size="avatar-sm" />
                <span className="rail-account-meta">
                  <span className="rail-account-name">
                    {user.displayName || `@${user.username}`}
                  </span>
                  {user.displayName && (
                    <span className="rail-account-handle">@{user.username}</span>
                  )}
                </span>
              </button>
              <button
                type="button"
                className="icon-btn rail-logout-btn"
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
              className="btn btn-ink rail-signin-btn"
              onClick={onLoginClick}
            >
              <UserIcon className="icon icon-sm" />
              <span className="rail-label">Log in</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
