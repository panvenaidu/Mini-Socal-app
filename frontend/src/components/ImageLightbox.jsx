import { useEffect } from 'react';
import { Avatar } from '../utils/avatar';
import { fullDate, timeAgo } from '../utils/timeAgo';
import { CloseIcon } from './Icons';

export default function ImageLightbox({ post, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  if (!post?.image) return null;

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo by @${post.username}`}
      onClick={onClose}
    >
      <div className="lightbox-topbar" onClick={(e) => e.stopPropagation()}>
        <div className="lightbox-author">
          <Avatar username={post.username} src={post.authorAvatar} size="avatar-sm" />
          <span className="lightbox-handle">{post.authorDisplayName || `@${post.username}`}</span>
          <span className="lightbox-dot" aria-hidden="true">
            ·
          </span>
          <time className="lightbox-time" title={fullDate(post.createdAt)}>
            {timeAgo(post.createdAt)}
          </time>
        </div>
        <button
          type="button"
          className="lightbox-close"
          onClick={onClose}
          aria-label="Close image viewer"
        >
          <CloseIcon className="icon icon-sm" />
        </button>
      </div>

      <div className="lightbox-stage" onClick={(e) => e.stopPropagation()}>
        <img
          src={post.image}
          alt={post.text ? `Image posted by @${post.username}` : `Photo by @${post.username}`}
        />
      </div>

      {post.text && (
        <p className="lightbox-caption" onClick={(e) => e.stopPropagation()}>
          {post.text}
        </p>
      )}
    </div>
  );
}
