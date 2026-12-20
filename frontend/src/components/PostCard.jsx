import { useEffect, useRef, useState } from 'react';
import { Avatar } from '../utils/avatar';
import { renderRichText } from '../utils/richText';
import { fullDate, timeAgo } from '../utils/timeAgo';

const LONG_TEXT_THRESHOLD = 340;
const MAX_TEXT = 1000;

export function idOf(value) {
  if (!value) return '';
  if (typeof value === 'object') return String(value._id || value.id || '');
  return String(value);
}

function HeartIcon({ filled, large = false }) {
  return (
    <svg
      className={large ? 'icon icon-heart-pop' : 'icon'}
      viewBox="0 0 24 24"
      fill={filled ? '#E11D48' : 'none'}
      stroke={filled ? '#E11D48' : 'currentColor'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19.5 12.57 12 20l-7.5-7.43A5 5 0 1 1 12 6.01a5 5 0 1 1 7.5 6.56Z" />
    </svg>
  );
}

function CommentIcon() {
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
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
    </svg>
  );
}

function BookmarkIcon({ filled }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" />
    </svg>
  );
}

function ShareIcon() {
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
      <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" />
      <path d="m16 6-4-4-4 4" />
      <path d="M12 2v13" />
    </svg>
  );
}

export default function PostCard({
  post,
  user,
  saved,
  likePending,
  commentPending,
  deletePending,
  editPending,
  commentDeletePending,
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
  showToast,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.text || '');
  const [textExpanded, setTextExpanded] = useState(false);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [imageErrorSrc, setImageErrorSrc] = useState('');
  const [heartPop, setHeartPop] = useState(0);
  const commentInputRef = useRef(null);
  const menuWrapRef = useRef(null);
  const tapTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (e) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const likes = Array.isArray(post.likes) ? post.likes : [];
  const likedBy = Array.isArray(post.likedBy) ? post.likedBy : [];
  const comments = Array.isArray(post.comments) ? post.comments : [];
  const liked = Boolean(user) && likes.some((id) => idOf(id) === String(user.id));
  const isOwnPost =
    Boolean(user) &&
    (idOf(post.author) === String(user.id) || post.username === user.username);
  const showImage = Boolean(post.image) && imageErrorSrc !== post.image;

  const isLongText = Boolean(post.text) && post.text.length > LONG_TEXT_THRESHOLD;
  const displayedText =
    isLongText && !textExpanded
      ? `${post.text.slice(0, LONG_TEXT_THRESHOLD).trimEnd()}…`
      : post.text;

  const visibleComments = commentsExpanded ? comments : comments.slice(-2);
  const hiddenCount = comments.length - visibleComments.length;

  // Distinguish single click (open lightbox) from double click (heart-pop like).
  const handleImageClick = () => {
    if (tapTimerRef.current) {
      clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;
      if (!user) {
        onRequireAuth();
        return;
      }
      setHeartPop((n) => n + 1);
      if (!liked && !likePending) onLike(post, { likeOnly: true });
      return;
    }
    tapTimerRef.current = setTimeout(() => {
      tapTimerRef.current = null;
      onImageClick?.(post);
    }, 220);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/#post-${post._id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `@${post.username} on 3W Social`,
          text: post.text ? post.text.slice(0, 120) : 'Check out this post on 3W Social',
          url,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast('Link copied');
    } catch {
      showToast('Could not copy the link.');
    }
  };

  const submitEdit = async (e) => {
    e?.preventDefault();
    const clean = editText.trim();
    if ((!clean && !post.image) || editPending) return;
    if (clean === (post.text || '').trim()) {
      setEditing(false);
      return;
    }
    try {
      await onEdit(post, clean);
      setEditing(false);
    } catch {
      // Error already toasted by App
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || commentPending) return;
    try {
      await onComment(post, text);
      setCommentText('');
    } catch {
      // Error already toasted by App; keep the draft.
    }
  };

  const focusComment = () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    commentInputRef.current?.focus();
  };

  const otherLikesCount = Math.max(0, likes.length - likedBy.length);
  const shownLikers = likedBy.slice(0, 2);
  const remainingNamed = Math.max(0, likedBy.length - shownLikers.length) + otherLikesCount;

  return (
    <article className="card post" id={`post-${post._id}`}>
      <div className="post-head">
        <button
          type="button"
          className="post-author"
          onClick={() => onAuthorClick(post.username)}
          aria-label={`Show posts by @${post.username}`}
        >
          <Avatar username={post.username} />
          <span className="post-author-meta">
            <span className="post-username">@{post.username}</span>
            <span className="post-time" title={fullDate(post.createdAt)}>
              {timeAgo(post.createdAt)}
              {post.editedAt ? ' · edited' : ''}
            </span>
          </span>
        </button>

        {isOwnPost && (
          <div className="post-menu-wrap" ref={menuWrapRef}>
            <button
              type="button"
              className="icon-btn"
              aria-label="Post options"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              disabled={deletePending || editPending}
              onClick={() => setMenuOpen((open) => !open)}
            >
              ⋯
            </button>
            {menuOpen && (
              <div className="post-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className="post-menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmingDelete(false);
                    setEditText(post.text || '');
                    setEditing(true);
                  }}
                >
                  Edit post
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="post-menu-item danger"
                  onClick={() => {
                    setMenuOpen(false);
                    setEditing(false);
                    setConfirmingDelete(true);
                  }}
                >
                  Delete post
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {confirmingDelete && (
        <div className="confirm-row" role="alert">
          <span>Delete this post?</span>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            disabled={deletePending}
            onClick={() => setConfirmingDelete(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger btn-small"
            disabled={deletePending}
            onClick={() => onDelete(post)}
          >
            {deletePending ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      )}

      {editing ? (
        <form className="edit-post-form" onSubmit={submitEdit}>
          <textarea
            className="edit-post-textarea"
            value={editText}
            maxLength={MAX_TEXT}
            rows={3}
            disabled={editPending}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                submitEdit();
              } else if (e.key === 'Escape') {
                setEditing(false);
              }
            }}
            aria-label="Edit post text"
            autoFocus
          />
          <div className="edit-post-actions">
            <span className="edit-char-count">
              {editText.length}/{MAX_TEXT}
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              disabled={editPending}
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-small"
              disabled={editPending || (!editText.trim() && !post.image)}
            >
              {editPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      ) : (
        post.text && (
          <p className="post-text">
            {renderRichText(displayedText, { onTagClick, onAuthorClick })}
            {isLongText && (
              <button
                type="button"
                className="link-btn read-more-btn"
                onClick={() => setTextExpanded((v) => !v)}
              >
                {textExpanded ? ' Show less' : ' Read more'}
              </button>
            )}
          </p>
        )
      )}

      {showImage && (
        <div
          className="post-image-wrap"
          onClick={handleImageClick}
          title="Click to expand · Double-click to like"
        >
          <img
            className="post-image"
            src={post.image}
            alt={post.text ? `Image by @${post.username}` : `Post by @${post.username}`}
            loading="lazy"
            draggable="false"
            onError={() => setImageErrorSrc(post.image)}
          />
          {heartPop > 0 && (
            <span key={heartPop} className="heart-pop" aria-hidden="true">
              <HeartIcon filled large />
            </span>
          )}
        </div>
      )}

      <div className="post-actions">
        <button
          type="button"
          className={liked ? 'action-btn liked' : 'action-btn'}
          disabled={likePending}
          onClick={() => onLike(post)}
          aria-pressed={liked}
          aria-label={liked ? 'Unlike post' : 'Like post'}
        >
          <HeartIcon filled={liked} />
          <span>{likes.length}</span>
        </button>

        <button
          type="button"
          className="action-btn"
          onClick={focusComment}
          aria-label="Comment on post"
        >
          <CommentIcon />
          <span>{comments.length}</span>
        </button>

        <button
          type="button"
          className={saved ? 'action-btn saved' : 'action-btn'}
          onClick={() => onToggleSave(post)}
          aria-pressed={saved}
          aria-label={saved ? 'Remove from saved' : 'Save post'}
          title={saved ? 'Saved' : 'Save post'}
        >
          <BookmarkIcon filled={saved} />
        </button>

        <button
          type="button"
          className="action-btn action-share"
          onClick={handleShare}
          aria-label="Share post"
        >
          <ShareIcon />
          <span>Share</span>
        </button>
      </div>

      {shownLikers.length > 0 && (
        <p className="liked-by-strip">
          Liked by{' '}
          {shownLikers.map((name, idx) => (
            <span key={name}>
              {idx > 0 && (remainingNamed > 0 ? ', ' : ' and ')}
              <button
                type="button"
                className="liked-by-user"
                onClick={() => onAuthorClick(name)}
              >
                @{name}
              </button>
            </span>
          ))}
          {remainingNamed > 0 &&
            ` and ${remainingNamed} ${remainingNamed === 1 ? 'other' : 'others'}`}
        </p>
      )}

      {comments.length > 0 && (
        <div className="comments">
          {hiddenCount > 0 && (
            <button
              type="button"
              className="link-btn comments-toggle"
              onClick={() => setCommentsExpanded(true)}
            >
              View all {comments.length} comments
            </button>
          )}
          {commentsExpanded && comments.length > 2 && (
            <button
              type="button"
              className="link-btn comments-toggle"
              onClick={() => setCommentsExpanded(false)}
            >
              Hide comments
            </button>
          )}
          {visibleComments.map((comment) => {
            const canDeleteComment =
              Boolean(user) &&
              (idOf(comment.user) === String(user.id) ||
                comment.username === user.username ||
                isOwnPost);
            const deleting = commentDeletePending.has(String(comment._id));
            return (
              <div className="comment" key={comment._id}>
                <Avatar username={comment.username} size="avatar-small" />
                <p className="comment-body">
                  <button
                    type="button"
                    className="comment-username"
                    onClick={() => onAuthorClick(comment.username)}
                  >
                    @{comment.username}
                  </button>{' '}
                  {renderRichText(comment.text, { onTagClick, onAuthorClick })}{' '}
                  <span className="comment-time" title={fullDate(comment.createdAt)}>
                    {timeAgo(comment.createdAt)}
                  </span>
                </p>
                {canDeleteComment && (
                  <button
                    type="button"
                    className="comment-delete"
                    disabled={deleting}
                    aria-label="Delete comment"
                    onClick={() => onDeleteComment(post, comment)}
                  >
                    {deleting ? '…' : '×'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <form className="comment-box" onSubmit={submitComment}>
        <input
          ref={commentInputRef}
          type="text"
          placeholder={user ? 'Add a comment…' : 'Log in to comment'}
          value={commentText}
          maxLength={500}
          disabled={commentPending}
          readOnly={!user}
          onClick={() => {
            if (!user) onRequireAuth();
          }}
          onChange={(e) => setCommentText(e.target.value)}
          aria-label="Add a comment"
        />
        <button
          type="submit"
          className="btn btn-primary btn-small"
          disabled={!user || commentPending || commentText.trim().length === 0}
        >
          {commentPending ? 'Posting…' : 'Post'}
        </button>
      </form>
    </article>
  );
}
