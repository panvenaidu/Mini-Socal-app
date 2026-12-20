import { useEffect, useRef, useState } from 'react';
import { Avatar } from '../utils/avatar';
import { renderRichText } from '../utils/richText';
import { fullDate, timeAgo } from '../utils/timeAgo';
import {
  BookmarkIcon,
  CheckIcon,
  CloseIcon,
  CommentIcon,
  EditIcon,
  ExpandIcon,
  HeartIcon,
  MoreIcon,
  ShareIcon,
  TrashIcon,
} from './Icons';

const LONG_TEXT_THRESHOLD = 340;
const MAX_TEXT = 1000;

export function idOf(value) {
  if (!value) return '';
  if (typeof value === 'object') return String(value._id || value.id || '');
  return String(value);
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
  const [replyOpen, setReplyOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [imageErrorSrc, setImageErrorSrc] = useState('');
  const [heartPop, setHeartPop] = useState(0);
  const [justCopied, setJustCopied] = useState(false);

  const commentInputRef = useRef(null);
  const menuWrapRef = useRef(null);
  const tapTimerRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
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
  const hasImage = Boolean(post.image);
  const imageBroken = hasImage && imageErrorSrc === post.image;
  const showImage = hasImage && !imageBroken;

  const isLongText = Boolean(post.text) && post.text.length > LONG_TEXT_THRESHOLD;
  const displayedText =
    isLongText && !textExpanded
      ? `${post.text.slice(0, LONG_TEXT_THRESHOLD).trimEnd()}…`
      : post.text;

  const visibleComments = commentsExpanded ? comments : comments.slice(-2);
  const hiddenCount = comments.length - visibleComments.length;
  const showReplyForm = Boolean(user) && (replyOpen || commentText.length > 0);
  const hasThreadLine = comments.length > 0 || showReplyForm;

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
      setJustCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setJustCopied(false), 1800);
      showToast('Post link copied');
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
      setCommentsExpanded(true);
    } catch {
      // Error already toasted by App; keep the draft.
    }
  };

  const focusComment = () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setReplyOpen(true);
    setTimeout(() => commentInputRef.current?.focus(), 20);
  };

  const otherLikesCount = Math.max(0, likes.length - likedBy.length);
  const shownLikers = likedBy.slice(0, 2);
  const remainingNamed = Math.max(0, likedBy.length - shownLikers.length) + otherLikesCount;

  return (
    <article className="post" id={`post-${post._id}`}>
      <div className="post-gutter">
        <button
          type="button"
          className="post-avatar-btn"
          onClick={() => onAuthorClick(post.username)}
          aria-label={`View profile @${post.username}`}
        >
          <Avatar username={post.username} src={post.authorAvatar} />
        </button>
        {hasThreadLine && <span className="post-thread-line" aria-hidden="true" />}
      </div>

      <div className="post-content">
        <header className="post-meta-row">
          <div className="post-byline">
            <button
              type="button"
              className="post-handle"
              onClick={() => onAuthorClick(post.username)}
            >
              {post.authorDisplayName || `@${post.username}`}
            </button>
            {post.authorDisplayName && (
              <span className="post-handle-inline">@{post.username}</span>
            )}
            <span className="meta-dot" aria-hidden="true">
              ·
            </span>
            <time
              className="post-time"
              dateTime={post.createdAt}
              title={fullDate(post.createdAt)}
            >
              {timeAgo(post.createdAt)}
            </time>
            {post.editedAt && (
              <>
                <span className="meta-dot" aria-hidden="true">
                  ·
                </span>
                <span className="post-edited">edited</span>
              </>
            )}
          </div>

          {isOwnPost && (
            <div className="post-menu-wrap" ref={menuWrapRef}>
              <button
                type="button"
                className="icon-btn post-menu-trigger"
                aria-label="Post options"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                disabled={deletePending || editPending}
                onClick={() => setMenuOpen((open) => !open)}
              >
                <MoreIcon className="icon icon-sm" />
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
                    <EditIcon className="icon icon-xs" />
                    <span>Edit post</span>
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
                    <TrashIcon className="icon icon-xs" />
                    <span>Delete post</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </header>

        {confirmingDelete && (
          <div className="confirm-bar" role="alert">
            <span>Delete this post permanently?</span>
            <div className="confirm-bar-actions">
              <button
                type="button"
                className="btn btn-quiet btn-xs"
                disabled={deletePending}
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger btn-xs"
                disabled={deletePending}
                onClick={() => onDelete(post)}
              >
                {deletePending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        )}

        {editing ? (
          <form className="edit-form" onSubmit={submitEdit}>
            <textarea
              className="edit-textarea"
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
            <div className="edit-actions">
              <span className="edit-counter">
                {editText.length}/{MAX_TEXT}
              </span>
              <button
                type="button"
                className="btn btn-quiet btn-xs"
                disabled={editPending}
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-accent btn-xs"
                disabled={editPending || (!editText.trim() && !post.image)}
              >
                {editPending ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        ) : (
          post.text && (
            <p className="post-body">
              {renderRichText(displayedText, { onTagClick, onAuthorClick })}
              {isLongText && (
                <button
                  type="button"
                  className="text-link read-more"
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
            className="post-media"
            onClick={handleImageClick}
            title="Click to expand · Double-click to like"
          >
            <img
              className="post-media-img"
              src={post.image}
              alt={post.text ? `Image posted by @${post.username}` : `Photo by @${post.username}`}
              loading="lazy"
              draggable="false"
              onError={() => setImageErrorSrc(post.image)}
            />
            <button
              type="button"
              className="media-expand-hint"
              aria-label="Open full-size image"
              onClick={(e) => {
                e.stopPropagation();
                onImageClick?.(post);
              }}
            >
              <ExpandIcon className="icon icon-xs" />
            </button>
            {heartPop > 0 && (
              <span key={heartPop} className="heart-burst" aria-hidden="true">
                <HeartIcon filled large />
              </span>
            )}
          </div>
        )}

        {imageBroken && (
          <div className="media-fallback" role="img" aria-label="Image could not be loaded">
            <span>Image unavailable</span>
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
            <HeartIcon filled={liked} className="icon icon-sm" />
            {likes.length > 0 && <span className="action-count">{likes.length}</span>}
          </button>

          <button
            type="button"
            className="action-btn"
            onClick={focusComment}
            aria-label="Reply to post"
          >
            <CommentIcon className="icon icon-sm" />
            {comments.length > 0 && <span className="action-count">{comments.length}</span>}
          </button>

          <button
            type="button"
            className={saved ? 'action-btn saved' : 'action-btn'}
            onClick={() => onToggleSave(post)}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from saved' : 'Save post'}
            title={saved ? 'Saved' : 'Save post'}
          >
            <BookmarkIcon filled={saved} className="icon icon-sm" />
          </button>

          <button
            type="button"
            className={justCopied ? 'action-btn action-share copied' : 'action-btn action-share'}
            onClick={handleShare}
            aria-label="Share post"
          >
            {justCopied ? (
              <>
                <CheckIcon className="icon icon-sm" />
                <span className="action-label">Copied</span>
              </>
            ) : (
              <>
                <ShareIcon className="icon icon-sm" />
                <span className="action-label">Share</span>
              </>
            )}
          </button>
        </div>

        {shownLikers.length > 0 && (
          <p className="liked-by">
            Liked by{' '}
            {shownLikers.map((name, idx) => (
              <span key={name}>
                {idx > 0 && (remainingNamed > 0 ? ', ' : ' and ')}
                <button
                  type="button"
                  className="liked-by-name"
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
          <div className="replies">
            {hiddenCount > 0 && (
              <button
                type="button"
                className="replies-toggle"
                onClick={() => setCommentsExpanded(true)}
              >
                View all {comments.length} replies
              </button>
            )}
            {commentsExpanded && comments.length > 2 && (
              <button
                type="button"
                className="replies-toggle"
                onClick={() => setCommentsExpanded(false)}
              >
                Hide earlier replies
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
                <div className="reply" key={comment._id}>
                  <button
                    type="button"
                    className="reply-avatar-btn"
                    onClick={() => onAuthorClick(comment.username)}
                    aria-label={`View profile @${comment.username}`}
                  >
                    <Avatar
                      username={comment.username}
                      src={comment.authorAvatar}
                      size="avatar-xs"
                    />
                  </button>
                  <div className="reply-main">
                    <div className="reply-line">
                      <button
                        type="button"
                        className="reply-handle"
                        onClick={() => onAuthorClick(comment.username)}
                      >
                        {comment.authorDisplayName || `@${comment.username}`}
                      </button>
                      <span className="reply-time" title={fullDate(comment.createdAt)}>
                        {timeAgo(comment.createdAt)}
                      </span>
                    </div>
                    <p className="reply-text">
                      {renderRichText(comment.text, { onTagClick, onAuthorClick })}
                    </p>
                  </div>
                  {canDeleteComment && (
                    <button
                      type="button"
                      className="reply-delete"
                      disabled={deleting}
                      aria-label="Delete reply"
                      onClick={() => onDeleteComment(post, comment)}
                    >
                      <CloseIcon className="icon icon-xs" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {showReplyForm && (
          <form className="reply-form" onSubmit={submitComment}>
            <Avatar username={user.username} src={user.avatar} size="avatar-xs" />
            <input
              ref={commentInputRef}
              type="text"
              placeholder={`Reply to @${post.username}…`}
              value={commentText}
              maxLength={500}
              disabled={commentPending}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && !commentText.trim()) {
                  setReplyOpen(false);
                }
              }}
              aria-label="Add a reply"
            />
            <button
              type="submit"
              className="btn btn-accent btn-xs"
              disabled={commentPending || commentText.trim().length === 0}
            >
              {commentPending ? 'Sending…' : 'Reply'}
            </button>
          </form>
        )}

        {!user && comments.length > 0 && (
          <button
            type="button"
            className="reply-guest-trigger"
            onClick={onRequireAuth}
          >
            Log in to reply…
          </button>
        )}
      </div>
    </article>
  );
}
