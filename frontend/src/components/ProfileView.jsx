import { useState } from 'react';
import { Avatar, coverTone } from '../utils/avatar';
import { renderRichText } from '../utils/richText';
import { fullDate, timeAgo } from '../utils/timeAgo';
import {
  CalendarIcon,
  CommentIcon,
  EditIcon,
  ExternalIcon,
  HeartIcon,
  LinkIcon,
  MapPinIcon,
  ShareIcon,
  UserCheckIcon,
  UserPlusIcon,
} from './Icons';
import PostCard from './PostCard';
import SkeletonCard from './SkeletonCard';

function formatMonthYear(dateValue) {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString([], { month: 'long', year: 'numeric' });
}

function cleanWebsiteLabel(url) {
  return String(url || '')
    .replace(/^https?:\/\//i, '')
    .replace(/\/$/, '');
}

export default function ProfileView({
  profile,
  profileLoading,
  profileError,
  activeTab,
  onTabChange,
  onRetryProfile,
  onToggleFollow,
  followPending,
  onEditProfile,
  onOpenFollowList,
  onShareProfile,
  // Feed & interaction props
  user,
  posts,
  postsLoading,
  mediaPosts,
  mediaLoading,
  likedPosts,
  likesLoading,
  likesUnavailable,
  replies,
  repliesLoading,
  savedMap,
  pendingLikes,
  pendingComments,
  pendingDeletes,
  pendingEdits,
  pendingCommentDeletes,
  onLike,
  onEdit,
  onDelete,
  onToggleSave,
  onComment,
  onDeleteComment,
  onAuthorClick,
  onTagClick,
  onImageClick,
  onRequireAuth,
  onJumpToPost,
  showToast,
  fallbackAuthor,
  fallbackStats,
  fallbackRank,
}) {
  const [coverFailed, setCoverFailed] = useState(false);

  const username = profile?.username || fallbackAuthor || '';
  const displayName = profile?.displayName || '';
  const bio = profile?.bio || '';
  const location = profile?.location || '';
  const website = profile?.website || '';
  const avatar = profile?.avatar || '';
  const coverImage = profile?.coverImage || '';
  const isLegacy = Boolean(profile?.isLegacy);
  const isSelf = Boolean(
    profile?.isSelf || (user && username && user.username.toLowerCase() === username.toLowerCase()),
  );
  const isFollowing = Boolean(profile?.isFollowing);
  const followersCount = profile?.followersCount ?? 0;
  const followingCount = profile?.followingCount ?? 0;
  const stats = profile?.stats || fallbackStats || {
    postCount: 0,
    mediaCount: 0,
    totalLikes: 0,
    totalComments: 0,
    repliesCount: 0,
    likesGivenCount: 0,
  };
  const rank = profile?.rank ?? fallbackRank ?? null;
  const topTags = profile?.topTags || [];
  const joinedLabel = formatMonthYear(profile?.createdAt || stats.firstPostAt);

  const showCoverImg = Boolean(coverImage) && !coverFailed;

  const tabs = [
    { id: 'posts', label: 'Posts', count: stats.postCount },
    { id: 'replies', label: 'Replies', count: stats.repliesCount },
    { id: 'media', label: 'Media', count: stats.mediaCount },
    { id: 'likes', label: 'Likes', count: isLegacy ? 0 : stats.likesGivenCount },
    { id: 'about', label: 'About', count: null },
  ];

  const handleOpenCover = () => {
    if (!showCoverImg) return;
    onImageClick?.({
      username,
      image: coverImage,
      text: `${displayName || `@${username}`} — profile cover`,
      createdAt: profile?.createdAt || new Date().toISOString(),
    });
  };

  const handleOpenAvatar = () => {
    if (!avatar) return;
    onImageClick?.({
      username,
      image: avatar,
      text: displayName || `@${username}`,
      createdAt: profile?.createdAt || new Date().toISOString(),
    });
  };

  return (
    <section className="profile-view" aria-label={`Profile @${username}`}>
      {/* Cover Banner */}
      <div
        className={showCoverImg ? 'profile-cover has-image' : 'profile-cover'}
        style={!showCoverImg ? { backgroundColor: coverTone(username) } : undefined}
        onClick={showCoverImg ? handleOpenCover : undefined}
        role={showCoverImg ? 'button' : undefined}
        tabIndex={showCoverImg ? 0 : undefined}
        onKeyDown={showCoverImg ? (e) => e.key === 'Enter' && handleOpenCover() : undefined}
        aria-label={showCoverImg ? 'View cover image' : undefined}
      >
        {showCoverImg && (
          <img
            src={coverImage}
            alt={`Cover image for @${username}`}
            onError={() => setCoverFailed(true)}
          />
        )}
      </div>

      {/* Header body */}
      <div className="profile-summary">
        <div className="profile-top-row">
          <button
            type="button"
            className={avatar ? 'profile-avatar-frame clickable' : 'profile-avatar-frame'}
            onClick={avatar ? handleOpenAvatar : undefined}
            aria-label={avatar ? `View @${username}'s photo` : undefined}
          >
            <Avatar username={username} src={avatar} size="avatar-xl" />
          </button>

          <div className="profile-action-row">
            <button
              type="button"
              className="icon-btn profile-share-btn"
              onClick={() => onShareProfile(username)}
              aria-label={`Share @${username}'s profile`}
              title="Copy profile link"
            >
              <ShareIcon className="icon icon-sm" />
            </button>

            {isSelf ? (
              <button
                type="button"
                className="btn btn-quiet btn-sm"
                onClick={onEditProfile}
              >
                <EditIcon className="icon icon-xs" />
                <span>Edit profile</span>
              </button>
            ) : (
              <button
                type="button"
                className={
                  isFollowing
                    ? 'btn btn-quiet btn-sm follow-btn following'
                    : 'btn btn-accent btn-sm follow-btn'
                }
                disabled={followPending || (profileLoading && !profile)}
                onClick={() => onToggleFollow(username)}
                aria-pressed={isFollowing}
              >
                {isFollowing ? (
                  <>
                    <UserCheckIcon className="icon icon-xs" />
                    <span className="follow-label-default">Following</span>
                    <span className="follow-label-hover">Unfollow</span>
                  </>
                ) : (
                  <>
                    <UserPlusIcon className="icon icon-xs" />
                    <span>{followPending ? 'Saving…' : 'Follow'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="profile-identity">
          <div className="profile-display-row">
            <h2 className="profile-display-name">
              {displayName || `@${username}`}
            </h2>
            {rank && rank <= 3 && (
              <span className="rank-chip">#{rank} voice</span>
            )}
          </div>
          {displayName && <p className="profile-handle-sub">@{username}</p>}
        </div>

        {bio ? (
          <p className="profile-bio">
            {renderRichText(bio, { onTagClick, onAuthorClick })}
          </p>
        ) : isSelf ? (
          <button
            type="button"
            className="profile-add-bio"
            onClick={onEditProfile}
          >
            Add a bio so people know what you&apos;re about.
          </button>
        ) : null}

        {(location || website || joinedLabel) && (
          <div className="profile-meta-chips">
            {location && (
              <span className="profile-meta-item">
                <MapPinIcon className="icon icon-xs" />
                <span>{location}</span>
              </span>
            )}
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="profile-meta-item profile-meta-link"
              >
                <LinkIcon className="icon icon-xs" />
                <span>{cleanWebsiteLabel(website)}</span>
              </a>
            )}
            {joinedLabel && (
              <span className="profile-meta-item">
                <CalendarIcon className="icon icon-xs" />
                <span>
                  {isLegacy ? `Active since ${joinedLabel}` : `Joined ${joinedLabel}`}
                </span>
              </span>
            )}
          </div>
        )}

        <div className="profile-social-counts">
          <button
            type="button"
            className="social-count-btn"
            onClick={() => onOpenFollowList('following')}
          >
            <strong>{followingCount}</strong>{' '}
            <span>Following</span>
          </button>
          <button
            type="button"
            className="social-count-btn"
            onClick={() => onOpenFollowList('followers')}
          >
            <strong>{followersCount}</strong>{' '}
            <span>{followersCount === 1 ? 'Follower' : 'Followers'}</span>
          </button>
          <span className="social-count-static">
            <strong>{stats.postCount}</strong>{' '}
            <span>{stats.postCount === 1 ? 'Post' : 'Posts'}</span>
          </span>
        </div>

        {profileError && (
          <div className="profile-inline-alert" role="alert">
            <span>{profileError}</span>
            <button type="button" className="text-link" onClick={onRetryProfile}>
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <nav className="profile-tabs" aria-label="Profile sections">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={active ? 'profile-tab active' : 'profile-tab'}
              aria-current={active ? 'page' : undefined}
              onClick={() => onTabChange(tab.id)}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span className="profile-tab-count">{tab.count}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Tab Content */}
      <div className="profile-tab-panel">
        {activeTab === 'posts' && (
          postsLoading ? (
            <div className="post-list" aria-label="Loading posts">
              <SkeletonCard withImage />
              <SkeletonCard />
            </div>
          ) : posts.length === 0 ? (
            <div className="empty-state">
              <p>
                {isSelf
                  ? 'You have not posted anything yet.'
                  : `@${username} has not posted anything yet.`}
              </p>
            </div>
          ) : (
            <div className="post-list">
              {posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  user={user}
                  saved={Boolean(savedMap[String(post._id)])}
                  likePending={pendingLikes.has(String(post._id))}
                  commentPending={pendingComments.has(String(post._id))}
                  deletePending={pendingDeletes.has(String(post._id))}
                  editPending={pendingEdits.has(String(post._id))}
                  commentDeletePending={pendingCommentDeletes}
                  onLike={onLike}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onToggleSave={onToggleSave}
                  onComment={onComment}
                  onDeleteComment={onDeleteComment}
                  onAuthorClick={onAuthorClick}
                  onTagClick={onTagClick}
                  onImageClick={onImageClick}
                  onRequireAuth={onRequireAuth}
                  showToast={showToast}
                />
              ))}
            </div>
          )
        )}

        {activeTab === 'replies' && (
          repliesLoading ? (
            <div className="post-list" aria-label="Loading replies">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : replies.length === 0 ? (
            <div className="empty-state">
              <p>No replies by @{username} yet.</p>
            </div>
          ) : (
            <div className="reply-history-list">
              {replies.map((item) => (
                <article key={`${item.postId}-${item._id}`} className="reply-history-item">
                  <button
                    type="button"
                    className="reply-context-link"
                    onClick={() => onJumpToPost(item.postId)}
                  >
                    <span>Replying to</span>{' '}
                    <strong>@{item.postAuthor}</strong>
                    {item.postExcerpt ? (
                      <span className="reply-context-excerpt"> — &ldquo;{item.postExcerpt}&rdquo;</span>
                    ) : item.postHasImage ? (
                      <span className="reply-context-excerpt"> — photo post</span>
                    ) : null}
                  </button>
                  <div className="reply-history-row">
                    <Avatar username={item.username} src={item.authorAvatar || avatar} size="avatar-sm" />
                    <div className="reply-history-body">
                      <div className="reply-line">
                        <span className="reply-handle">
                          {item.authorDisplayName || `@${item.username}`}
                        </span>
                        <span className="meta-dot" aria-hidden="true">·</span>
                        <time className="reply-time" title={fullDate(item.createdAt)}>
                          {timeAgo(item.createdAt)}
                        </time>
                      </div>
                      <p className="reply-text">
                        {renderRichText(item.text, { onTagClick, onAuthorClick })}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )
        )}

        {activeTab === 'media' && (
          mediaLoading ? (
            <div className="media-grid-skeleton" aria-label="Loading media">
              <div className="skel media-grid-tile" />
              <div className="skel media-grid-tile" />
              <div className="skel media-grid-tile" />
            </div>
          ) : mediaPosts.length === 0 ? (
            <div className="empty-state">
              <p>No photos shared by @{username} yet.</p>
            </div>
          ) : (
            <div className="media-grid">
              {mediaPosts.map((post) => (
                <button
                  key={post._id}
                  type="button"
                  className="media-grid-item"
                  onClick={() => onImageClick?.(post)}
                  aria-label={post.text || `Photo by @${post.username}`}
                >
                  <img
                    src={post.image}
                    alt={post.text || `Photo by @${post.username}`}
                    loading="lazy"
                  />
                  <span className="media-grid-overlay" aria-hidden="true">
                    <span>
                      <HeartIcon filled className="icon icon-xs" />
                      {Array.isArray(post.likes) ? post.likes.length : 0}
                    </span>
                    <span>
                      <CommentIcon className="icon icon-xs" />
                      {Array.isArray(post.comments) ? post.comments.length : 0}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )
        )}

        {activeTab === 'likes' && (
          likesLoading ? (
            <div className="post-list" aria-label="Loading liked posts">
              <SkeletonCard />
              <SkeletonCard withImage />
            </div>
          ) : likesUnavailable ? (
            <div className="empty-state">
              <p>
                Liked-post history is only tracked for active registered accounts. @{username}&apos;s posts were imported before account sign-up.
              </p>
            </div>
          ) : likedPosts.length === 0 ? (
            <div className="empty-state">
              <p>No liked posts by @{username} yet.</p>
            </div>
          ) : (
            <div className="post-list">
              {likedPosts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  user={user}
                  saved={Boolean(savedMap[String(post._id)])}
                  likePending={pendingLikes.has(String(post._id))}
                  commentPending={pendingComments.has(String(post._id))}
                  deletePending={pendingDeletes.has(String(post._id))}
                  editPending={pendingEdits.has(String(post._id))}
                  commentDeletePending={pendingCommentDeletes}
                  onLike={onLike}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onToggleSave={onToggleSave}
                  onComment={onComment}
                  onDeleteComment={onDeleteComment}
                  onAuthorClick={onAuthorClick}
                  onTagClick={onTagClick}
                  onImageClick={onImageClick}
                  onRequireAuth={onRequireAuth}
                  showToast={showToast}
                />
              ))}
            </div>
          )
        )}

        {activeTab === 'about' && (
          <div className="about-panel">
            <div className="about-block">
              <div className="about-block-head">
                <h3>About</h3>
                {isSelf && (
                  <button
                    type="button"
                    className="text-link about-edit-link"
                    onClick={onEditProfile}
                  >
                    Edit
                  </button>
                )}
              </div>
              {bio ? (
                <p className="about-bio-text">
                  {renderRichText(bio, { onTagClick, onAuthorClick })}
                </p>
              ) : (
                <p className="about-muted">
                  {isSelf
                    ? 'Write a short bio, add your location, or share a website link.'
                    : `@${username} has not added a bio yet.`}
                </p>
              )}
            </div>

            <div className="about-block">
              <h3>Profile details</h3>
              <dl className="about-details">
                <div className="about-detail-row">
                  <dt>Handle</dt>
                  <dd>@{username}</dd>
                </div>
                {displayName && (
                  <div className="about-detail-row">
                    <dt>Name</dt>
                    <dd>{displayName}</dd>
                  </div>
                )}
                {location && (
                  <div className="about-detail-row">
                    <dt>Location</dt>
                    <dd>{location}</dd>
                  </div>
                )}
                {website && (
                  <div className="about-detail-row">
                    <dt>Website</dt>
                    <dd>
                      <a
                        href={website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="about-website-link"
                      >
                        <span>{cleanWebsiteLabel(website)}</span>
                        <ExternalIcon className="icon icon-xs" />
                      </a>
                    </dd>
                  </div>
                )}
                {joinedLabel && (
                  <div className="about-detail-row">
                    <dt>{isLegacy ? 'Active since' : 'Joined'}</dt>
                    <dd>{joinedLabel}</dd>
                  </div>
                )}
                {rank && (
                  <div className="about-detail-row">
                    <dt>Community rank</dt>
                    <dd>#{rank} by likes</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="about-block">
              <h3>Activity summary</h3>
              <dl className="about-metrics">
                <div className="about-metric">
                  <dd>{stats.postCount}</dd>
                  <dt>Posts</dt>
                </div>
                <div className="about-metric">
                  <dd>{stats.mediaCount}</dd>
                  <dt>Photos</dt>
                </div>
                <div className="about-metric">
                  <dd>{stats.totalLikes}</dd>
                  <dt>Likes received</dt>
                </div>
                <div className="about-metric">
                  <dd>{stats.repliesCount}</dd>
                  <dt>Replies written</dt>
                </div>
                <div className="about-metric">
                  <dd>{stats.totalComments}</dd>
                  <dt>Comments received</dt>
                </div>
                {!isLegacy && (
                  <div className="about-metric">
                    <dd>{stats.likesGivenCount}</dd>
                    <dt>Likes given</dt>
                  </div>
                )}
              </dl>
            </div>

            {topTags.length > 0 && (
              <div className="about-block">
                <h3>Topics posted</h3>
                <div className="about-tags">
                  {topTags.map(({ tag, count }) => (
                    <button
                      key={tag}
                      type="button"
                      className="about-tag-btn"
                      onClick={() => onTagClick(tag)}
                    >
                      <span>#{tag}</span>
                      <span className="about-tag-count">{count}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLegacy && (
              <p className="about-legacy-note">
                This profile holds posts imported before account sign-up was enabled. You can still follow @{username} to track posts in your Following feed.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
