import { useEffect, useState } from 'react';
import { api } from '../api';
import { Avatar } from '../utils/avatar';
import { CloseIcon } from './Icons';

export default function FollowListModal({
  username,
  initialTab = 'followers',
  followersCount = 0,
  followingCount = 0,
  user,
  onClose,
  onSelectUser,
  onFollowChange,
  onRequireAuth,
  showToast,
}) {
  const [tab, setTab] = useState(initialTab);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingSet, setPendingSet] = useState(() => new Set());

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

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setItems([]);
    (async () => {
      try {
        const data = await api(
          `/users/${encodeURIComponent(username)}/${tab}?page=1&limit=50`,
          { suppressAuthExpired: true },
        );
        if (!cancelled) setItems(Array.isArray(data?.users) ? data.users : []);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Could not load list.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [username, tab]);

  const handleToggle = async (target) => {
    if (!user) {
      onClose();
      onRequireAuth();
      return;
    }
    const key = target.username.toLowerCase();
    if (pendingSet.has(key)) return;
    setPendingSet((prev) => new Set(prev).add(key));
    try {
      const res = await api(`/users/${encodeURIComponent(target.username)}/follow`, {
        method: 'POST',
      });
      setItems((prev) =>
        prev.map((row) =>
          row.username.toLowerCase() === key
            ? { ...row, isFollowing: Boolean(res?.following) }
            : row,
        ),
      );
      onFollowChange?.(target.username, res);
    } catch (err) {
      showToast?.(err?.message || 'Could not update follow status.');
    } finally {
      setPendingSet((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal modal-list"
        role="dialog"
        aria-modal="true"
        aria-label={`@${username} connections`}
      >
        <div className="edit-modal-head">
          <h2 className="edit-modal-title">@{username}</h2>
          <button
            type="button"
            className="modal-close-inline"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <CloseIcon className="icon icon-sm" />
          </button>
        </div>

        <div className="follow-modal-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'followers'}
            className={tab === 'followers' ? 'profile-tab active' : 'profile-tab'}
            onClick={() => setTab('followers')}
          >
            <span>Followers</span>
            <span className="profile-tab-count">{followersCount}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'following'}
            className={tab === 'following' ? 'profile-tab active' : 'profile-tab'}
            onClick={() => setTab('following')}
          >
            <span>Following</span>
            <span className="profile-tab-count">{followingCount}</span>
          </button>
        </div>

        <div className="follow-list-body">
          {loading ? (
            <div className="follow-list-loading">
              <div className="skel follow-skel-row" />
              <div className="skel follow-skel-row" />
              <div className="skel follow-skel-row" />
            </div>
          ) : error ? (
            <div className="empty-state compact">
              <p>{error}</p>
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state compact">
              <p>
                {tab === 'followers'
                  ? `No followers yet. Be the first to follow @${username}.`
                  : `@${username} is not following anyone yet.`}
              </p>
            </div>
          ) : (
            <ul className="follow-user-list">
              {items.map((person) => {
                const isSelf =
                  person.isSelf ||
                  (user && user.username.toLowerCase() === person.username.toLowerCase());
                const pending = pendingSet.has(person.username.toLowerCase());
                return (
                  <li key={person.username} className="follow-user-row">
                    <button
                      type="button"
                      className="follow-user-main"
                      onClick={() => {
                        onClose();
                        onSelectUser(person.username);
                      }}
                    >
                      <Avatar username={person.username} src={person.avatar} />
                      <span className="follow-user-meta">
                        <span className="follow-user-name">
                          {person.displayName || `@${person.username}`}
                        </span>
                        <span className="follow-user-handle">@{person.username}</span>
                        {person.bio && (
                          <span className="follow-user-bio">{person.bio}</span>
                        )}
                      </span>
                    </button>
                    {!isSelf && (
                      <button
                        type="button"
                        className={
                          person.isFollowing
                            ? 'btn btn-quiet btn-xs follow-btn following'
                            : 'btn btn-accent btn-xs follow-btn'
                        }
                        disabled={pending}
                        onClick={() => handleToggle(person)}
                      >
                        {person.isFollowing ? (
                          <>
                            <span className="follow-label-default">Following</span>
                            <span className="follow-label-hover">Unfollow</span>
                          </>
                        ) : (
                          <span>Follow</span>
                        )}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
