import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import TopBar from './components/TopBar';
import AuthModal from './components/AuthModal';
import Composer from './components/Composer';
import PostCard, { idOf } from './components/PostCard';
import SkeletonCard from './components/SkeletonCard';
import Toast from './components/Toast';

const PAGE_LIMIT = 10;
const EMPTY_AUTH_FORM = { username: '', email: '', password: '' };

function normalizeUser(user) {
  if (!user || typeof user !== 'object' || !user.username) return null;
  return { ...user, id: user.id || user._id || '' };
}

function loadStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.username) {
      localStorage.removeItem('user');
      return null;
    }
    if (!localStorage.getItem('token')) {
      localStorage.removeItem('user');
      return null;
    }
    return normalizeUser(parsed);
  } catch {
    localStorage.removeItem('user');
    return null;
  }
}

/** Accept { posts, page, hasMore, total } and, defensively, a bare array. */
function normalizeFeed(data, requestedPage) {
  if (Array.isArray(data)) {
    return { posts: data, page: requestedPage, hasMore: false, total: data.length };
  }
  const posts = Array.isArray(data?.posts) ? data.posts : [];
  return {
    posts,
    page: typeof data?.page === 'number' ? data.page : requestedPage,
    hasMore: typeof data?.hasMore === 'boolean' ? data.hasMore : posts.length >= PAGE_LIMIT,
    total: typeof data?.total === 'number' ? data.total : posts.length,
  };
}

function dedupePosts(list) {
  const seen = new Set();
  return list.filter((post) => {
    const id = String(post?._id ?? '');
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function mergePosts(first, second) {
  return dedupePosts([...first, ...second]);
}

async function fetchFeedPage(page, sort, author) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_LIMIT),
    sort,
  });
  if (author) params.set('author', author);
  const data = await api(`/posts?${params.toString()}`);
  return normalizeFeed(data, page);
}

function addPending(setter, ref, id) {
  ref.current.add(id);
  setter(new Set(ref.current));
}

function removePending(setter, ref, id) {
  ref.current.delete(id);
  setter(new Set(ref.current));
}

export default function App() {
  const [user, setUser] = useState(loadStoredUser);
  const [posts, setPosts] = useState([]);
  const [sort, setSort] = useState('foryou');
  const [authorFilter, setAuthorFilter] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showWakingHint, setShowWakingHint] = useState(false);
  const [feedError, setFeedError] = useState('');
  const [pendingNewPosts, setPendingNewPosts] = useState([]);
  const [toasts, setToasts] = useState([]);

  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState(EMPTY_AUTH_FORM);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [pendingLikes, setPendingLikes] = useState(() => new Set());
  const [pendingComments, setPendingComments] = useState(() => new Set());
  const [pendingDeletes, setPendingDeletes] = useState(() => new Set());
  const [pendingCommentDeletes, setPendingCommentDeletes] = useState(() => new Set());

  const stateRef = useRef({});
  const feedSeqRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const pollingRef = useRef(false);
  const refreshingRef = useRef(false);
  const sentinelRef = useRef(null);
  const toastIdRef = useRef(0);
  const hashHandledRef = useRef(false);
  const pendingLikesRef = useRef(new Set());
  const pendingCommentsRef = useRef(new Set());
  const pendingDeletesRef = useRef(new Set());
  const pendingCommentDeletesRef = useRef(new Set());

  // Keep a ref mirror of the latest state for intervals/observers/callbacks.
  useEffect(() => {
    stateRef.current = { user, posts, sort, authorFilter, page, hasMore, loadingInitial };
  });

  const showToast = useCallback((message) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3500);
  }, []);

  const toastError = useCallback(
    (err) => {
      // A 401 already produced the "Session expired" toast via auth-expired.
      if (err?.status !== 401) showToast(err?.message || 'Something went wrong. Please try again.');
    },
    [showToast],
  );

  const clearSession = useCallback((clearForm = true) => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    if (clearForm) {
      setAuthForm(EMPTY_AUTH_FORM);
      setAuthError('');
    }
  }, []);

  // Verify a stored session on mount; fail silently if it is no longer valid.
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await api('/auth/me', { suppressAuthExpired: true });
        const freshUser = normalizeUser(data?.user || data);
        if (!cancelled && freshUser?.username && localStorage.getItem('token') === token) {
          localStorage.setItem('user', JSON.stringify(freshUser));
          setUser(freshUser);
        }
      } catch {
        if (!cancelled && localStorage.getItem('token') === token) {
          clearSession(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Session expired mid-use (api.js cleared storage and dispatched this).
  useEffect(() => {
    const onAuthExpired = () => {
      const wasLoggedIn = Boolean(stateRef.current.user);
      clearSession(true);
      if (wasLoggedIn) showToast('Session expired');
    };
    window.addEventListener('auth-expired', onAuthExpired);
    return () => window.removeEventListener('auth-expired', onAuthExpired);
  }, [clearSession, showToast]);

  const loadFirstPage = useCallback(
    async (mode = 'initial') => {
      if (mode === 'refresh' && refreshingRef.current) return;
      if (mode === 'refresh') refreshingRef.current = true;
      const seq = ++feedSeqRef.current;
      const { sort: sortVal, authorFilter: authorVal } = stateRef.current;
      if (mode === 'initial') {
        setLoadingInitial(true);
        setPosts([]);
        setPage(1);
        setHasMore(false);
        setPendingNewPosts([]);
      } else {
        setRefreshing(true);
      }
      setFeedError('');
      try {
        const data = await fetchFeedPage(1, sortVal, authorVal);
        if (seq !== feedSeqRef.current) return;
        setPosts(dedupePosts(data.posts));
        setPage(data.page || 1);
        setHasMore(data.hasMore);
        setPendingNewPosts([]);
      } catch (err) {
        if (seq !== feedSeqRef.current) return;
        if (mode === 'initial') setFeedError(err.message);
        else toastError(err);
      } finally {
        if (mode === 'refresh') refreshingRef.current = false;
        if (seq === feedSeqRef.current) {
          setLoadingInitial(false);
          setRefreshing(false);
        }
      }
    },
    [toastError],
  );

  // Initial load, and reload whenever the tab or author filter changes.
  useEffect(() => {
    loadFirstPage('initial');
  }, [sort, authorFilter, loadFirstPage]);

  // "Waking up server…" hint if the first load is slow (cold start).
  useEffect(() => {
    if (!loadingInitial) {
      setShowWakingHint(false);
      return undefined;
    }
    const timer = setTimeout(() => setShowWakingHint(true), 3000);
    return () => clearTimeout(timer);
  }, [loadingInitial]);

  const loadMore = useCallback(async () => {
    const { sort: sortVal, authorFilter: authorVal, page: currentPage, hasMore: more, loadingInitial: initial } =
      stateRef.current;
    if (!more || initial || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const seq = feedSeqRef.current;
    try {
      const data = await fetchFeedPage(currentPage + 1, sortVal, authorVal);
      if (seq !== feedSeqRef.current) return;
      setPosts((prev) => mergePosts(prev, data.posts));
      setPage(data.page || currentPage + 1);
      setHasMore(data.hasMore);
    } catch (err) {
      if (seq === feedSeqRef.current) toastError(err);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [toastError]);

  // Infinite scroll.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingInitial, posts.length, loadMore]);

  // Poll for newer posts every 30s while the tab is visible. Never
  // auto-insert (that would jump the scroll) — offer a pill instead.
  useEffect(() => {
    const tick = async () => {
      if (document.hidden || pollingRef.current) return;
      const { sort: sortVal, authorFilter: authorVal, posts: current, loadingInitial: initial } =
        stateRef.current;
      if (initial) return;
      pollingRef.current = true;
      const seq = feedSeqRef.current;
      try {
        const data = await fetchFeedPage(1, sortVal, authorVal);
        if (seq !== feedSeqRef.current) return;
        const currentIds = new Set(stateRef.current.posts.map((post) => String(post._id)));
        const newestLoaded = current.reduce(
          (max, post) => Math.max(max, new Date(post.createdAt).getTime() || 0),
          0,
        );
        const newer = data.posts.filter(
          (post) =>
            !currentIds.has(String(post._id)) &&
            (current.length === 0 || (new Date(post.createdAt).getTime() || 0) > newestLoaded),
        );
        if (newer.length > 0) {
          setPendingNewPosts((prev) => mergePosts(newer, prev));
        }
      } catch {
        // Polling failures are silent; the next tick retries.
      } finally {
        pollingRef.current = false;
      }
    };
    const interval = setInterval(tick, 30000);
    return () => clearInterval(interval);
  }, [sort, authorFilter]);

  // If opened via a shared #post-<id> link, scroll to that post once loaded.
  useEffect(() => {
    if (hashHandledRef.current || loadingInitial || posts.length === 0) return;
    const match = window.location.hash.match(/^#post-(.+)$/);
    if (!match) {
      hashHandledRef.current = true;
      return;
    }
    const el = document.getElementById(`post-${match[1]}`);
    if (el) {
      hashHandledRef.current = true;
      el.scrollIntoView({ block: 'center' });
    }
  }, [posts, loadingInitial]);

  const openAuth = useCallback((mode = 'login') => {
    setAuthMode(mode);
    setAuthError('');
    setAuthOpen(true);
  }, []);

  const requireAuth = useCallback(() => openAuth('login'), [openAuth]);
  const closeAuth = useCallback(() => setAuthOpen(false), []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthSubmitting(true);
    setAuthError('');
    try {
      const payload =
        authMode === 'register'
          ? {
              username: authForm.username.trim(),
              email: authForm.email.trim(),
              password: authForm.password,
            }
          : { email: authForm.email.trim(), password: authForm.password };
      const data = await api(`/auth/${authMode}`, {
        method: 'POST',
        body: JSON.stringify(payload),
        suppressAuthExpired: true,
      });
      if (!data?.token || !data?.user) {
        throw new Error('Unexpected response from the server. Please try again.');
      }
      const loggedInUser = normalizeUser(data.user);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(loggedInUser));
      setUser(loggedInUser);
      setAuthForm(EMPTY_AUTH_FORM);
      setAuthError('');
      setAuthOpen(false);
      showToast(authMode === 'register' ? 'Account created' : 'Logged in');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    clearSession(true);
    showToast('Logged out');
  };

  const handleSortChange = (next) => {
    if (next === sort) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSort(next);
    window.scrollTo({ top: 0 });
  };

  const handleAuthorClick = useCallback((username) => {
    if (!username) return;
    setAuthorFilter((prev) => (prev === username ? prev : username));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleLogoClick = () => {
    if (sort === 'foryou' && !authorFilter) {
      loadFirstPage('refresh');
    } else {
      setAuthorFilter(null);
      setSort('foryou');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewPostsClick = () => {
    setPosts((prev) => mergePosts(pendingNewPosts, prev));
    setPendingNewPosts([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreatePost = async ({ text, image }) => {
    const payload = {};
    if (text) payload.text = text;
    if (image) payload.image = image;
    try {
      const data = await api('/posts', { method: 'POST', body: JSON.stringify(payload) });
      const post = data?.post || data;
      if (post?._id) {
        if (!authorFilter || post.username === authorFilter) {
          setPosts((prev) => mergePosts([post], prev));
        }
      } else {
        loadFirstPage('refresh');
      }
      showToast('Post published');
    } catch (err) {
      toastError(err);
      throw err;
    }
  };

  const handleLike = async (post, { likeOnly = false } = {}) => {
    if (!user) {
      requireAuth();
      return;
    }
    const id = String(post._id);
    if (pendingLikesRef.current.has(id)) return;
    const current = stateRef.current.posts.find((p) => String(p._id) === id) || post;
    const currentLikes = Array.isArray(current.likes) ? current.likes : [];
    const alreadyLiked = currentLikes.some((likeId) => idOf(likeId) === String(user.id));
    if (likeOnly && alreadyLiked) return;

    const optimisticLikes = alreadyLiked
      ? currentLikes.filter((likeId) => idOf(likeId) !== String(user.id))
      : [...currentLikes, user.id];
    setPosts((prev) =>
      prev.map((p) => (String(p._id) === id ? { ...p, likes: optimisticLikes } : p)),
    );

    addPending(setPendingLikes, pendingLikesRef, id);
    try {
      const data = await api(`/posts/${id}/like`, { method: 'POST' });
      const updated = data?.post || data;
      if (updated?._id) {
        setPosts((prev) => prev.map((p) => (String(p._id) === id ? updated : p)));
      } else if (Array.isArray(updated?.likes)) {
        setPosts((prev) =>
          prev.map((p) => (String(p._id) === id ? { ...p, likes: updated.likes } : p)),
        );
      }
    } catch (err) {
      // Roll back just the likes, preserving any other concurrent changes.
      setPosts((prev) =>
        prev.map((p) => (String(p._id) === id ? { ...p, likes: currentLikes } : p)),
      );
      toastError(err);
    } finally {
      removePending(setPendingLikes, pendingLikesRef, id);
    }
  };

  const handleComment = async (post, text) => {
    if (!user) {
      requireAuth();
      throw new Error('Log in to comment');
    }
    const id = String(post._id);
    if (pendingCommentsRef.current.has(id)) throw new Error('Comment already sending');
    addPending(setPendingComments, pendingCommentsRef, id);
    try {
      const data = await api(`/posts/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      const updated = data?.post || data;
      if (updated?._id && Array.isArray(updated.comments)) {
        setPosts((prev) => prev.map((p) => (String(p._id) === id ? updated : p)));
      } else {
        const comment =
          updated?._id && updated?.text
            ? updated
            : {
                _id: `local-${Date.now()}`,
                user: user.id,
                username: user.username,
                text,
                createdAt: new Date().toISOString(),
              };
        setPosts((prev) =>
          prev.map((p) => {
            if (String(p._id) !== id) return p;
            const comments = Array.isArray(p.comments) ? p.comments : [];
            if (comments.some((c) => String(c._id) === String(comment._id))) return p;
            return { ...p, comments: [...comments, comment] };
          }),
        );
      }
    } catch (err) {
      toastError(err);
      throw err;
    } finally {
      removePending(setPendingComments, pendingCommentsRef, id);
    }
  };

  const handleDeletePost = async (post) => {
    const id = String(post._id);
    if (pendingDeletesRef.current.has(id)) return;
    addPending(setPendingDeletes, pendingDeletesRef, id);
    try {
      await api(`/posts/${id}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => String(p._id) !== id));
      showToast('Post deleted');
    } catch (err) {
      toastError(err);
    } finally {
      removePending(setPendingDeletes, pendingDeletesRef, id);
    }
  };

  const handleDeleteComment = async (post, comment) => {
    const postId = String(post._id);
    const commentId = String(comment._id);
    if (pendingCommentDeletesRef.current.has(commentId)) return;
    addPending(setPendingCommentDeletes, pendingCommentDeletesRef, commentId);
    try {
      const data = await api(`/posts/${postId}/comments/${commentId}`, { method: 'DELETE' });
      const updated = data?.post || data;
      if (updated?._id && Array.isArray(updated.comments)) {
        setPosts((prev) => prev.map((p) => (String(p._id) === postId ? updated : p)));
      } else {
        setPosts((prev) =>
          prev.map((p) =>
            String(p._id) === postId
              ? {
                  ...p,
                  comments: (Array.isArray(p.comments) ? p.comments : []).filter(
                    (c) => String(c._id) !== commentId,
                  ),
                }
              : p,
          ),
        );
      }
      showToast('Comment deleted');
    } catch (err) {
      toastError(err);
    } finally {
      removePending(setPendingCommentDeletes, pendingCommentDeletesRef, commentId);
    }
  };

  return (
    <div className="app">
      <TopBar
        user={user}
        sort={sort}
        onSortChange={handleSortChange}
        onLogoClick={handleLogoClick}
        onLoginClick={() => openAuth('login')}
        onLogout={handleLogout}
        onUsernameClick={handleAuthorClick}
      />

      {pendingNewPosts.length > 0 && (
        <button type="button" className="new-posts-pill" onClick={handleNewPostsClick}>
          New posts ↑
        </button>
      )}

      <main className="feed-column">
        <Composer
          user={user}
          onCreate={handleCreatePost}
          onRequireAuth={requireAuth}
          showToast={showToast}
        />

        <div className="feed-toolbar">
          {authorFilter ? (
            <span className="author-pill">
              Showing posts by @{authorFilter}
              <button
                type="button"
                className="author-pill-clear"
                aria-label={`Clear filter for @${authorFilter}`}
                onClick={() => setAuthorFilter(null)}
              >
                ×
              </button>
            </span>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="btn btn-ghost btn-small refresh-btn"
            disabled={refreshing || loadingInitial}
            onClick={() => loadFirstPage('refresh')}
          >
            <svg
              className={refreshing ? 'icon spin' : 'icon'}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {showWakingHint && loadingInitial && (
          <p className="waking-hint">Waking up server… this can take a few seconds.</p>
        )}

        {feedError && !loadingInitial && (
          <div className="card empty-state" role="alert">
            <p>{feedError}</p>
            <button
              type="button"
              className="btn btn-primary btn-small"
              disabled={refreshing}
              onClick={() => loadFirstPage('initial')}
            >
              Try again
            </button>
          </div>
        )}

        {loadingInitial ? (
          <div className="feed" aria-label="Loading posts">
            <SkeletonCard withImage />
            <SkeletonCard />
            <SkeletonCard withImage />
          </div>
        ) : (
          <>
            {posts.length === 0 && !feedError ? (
              <div className="card empty-state">
                <p>
                  {authorFilter
                    ? `No posts by @${authorFilter} yet.`
                    : 'No posts yet. Be the first to share something.'}
                </p>
                {authorFilter && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={() => setAuthorFilter(null)}
                  >
                    Show all posts
                  </button>
                )}
              </div>
            ) : (
              <div className="feed">
                {posts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    user={user}
                    likePending={pendingLikes.has(String(post._id))}
                    commentPending={pendingComments.has(String(post._id))}
                    deletePending={pendingDeletes.has(String(post._id))}
                    commentDeletePending={pendingCommentDeletes}
                    onLike={handleLike}
                    onDelete={handleDeletePost}
                    onComment={handleComment}
                    onDeleteComment={handleDeleteComment}
                    onAuthorClick={handleAuthorClick}
                    onRequireAuth={requireAuth}
                    showToast={showToast}
                  />
                ))}
                {loadingMore && (
                  <>
                    <SkeletonCard />
                    <SkeletonCard withImage />
                  </>
                )}
              </div>
            )}

            <div ref={sentinelRef} className="scroll-sentinel" aria-hidden="true" />
            {posts.length > 0 && !hasMore && !loadingMore && (
              <p className="feed-end">You&apos;re all caught up</p>
            )}
          </>
        )}

        <footer className="footer">3W Social · React · Express · MongoDB</footer>
      </main>

      {authOpen && (
        <AuthModal
          mode={authMode}
          form={authForm}
          error={authError}
          submitting={authSubmitting}
          onModeChange={(mode) => {
            setAuthMode(mode);
            setAuthError('');
          }}
          onFormChange={setAuthForm}
          onSubmit={handleAuthSubmit}
          onClose={closeAuth}
        />
      )}

      <Toast toasts={toasts} />
    </div>
  );
}
