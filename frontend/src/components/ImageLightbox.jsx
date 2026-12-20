import { useEffect } from 'react';
import { Avatar } from '../utils/avatar';
import { timeAgo } from '../utils/timeAgo';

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
      <div className="lightbox-shell" onClick={(e) => e.stopPropagation()}>
        <div className="lightbox-head">
          <div className="lightbox-author">
            <Avatar username={post.username} size="avatar-small" />
            <span className="lightbox-username">@{post.username}</span>
            <span className="lightbox-time">· {timeAgo(post.createdAt)}</span>
          </div>
          <button
            type="button"
            className="lightbox-close"
            onClick={onClose}
            aria-label="Close image viewer"
          >
            ×
          </button>
        </div>
        <div className="lightbox-media">
          <img
            src={post.image}
            alt={post.text ? `Image by @${post.username}` : `Post by @${post.username}`}
          />
        </div>
        {post.text && <p className="lightbox-caption">{post.text}</p>}
      </div>
    </div>
  );
}
