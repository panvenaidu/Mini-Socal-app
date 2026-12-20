import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import NavRail from './components/NavRail';
import { MobileBottomNav, MobileTopHeader } from './components/MobileBar';
import AuthModal from './components/AuthModal';
import Composer from './components/Composer';
import PostCard, { idOf } from './components/PostCard';
import SkeletonCard from './components/SkeletonCard';
import Toast from './components/Toast';
import Sidebar, { DiscoverContent } from './components/Sidebar';
import ImageLightbox from './components/ImageLightbox';
import {
  ArrowLeftIcon,
  ArrowUpIcon,
  BookmarkIcon,
  CloseIcon,
  RefreshIcon,
  SearchIcon,
} from './components/Icons';
import { Avatar } from './utils/avatar';

const PAGE_LIMIT = 10;
const EMPTY_AUTH_FORM = { username: '', email: '', password: '' };
const SAVED_STORAGE_KEY = '3w_saved_posts_v1';
const THEME_STORAGE_KEY = '3w_theme_v1';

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

function loadSavedPosts() {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadInitialTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

/** Accept { posts, page, hasMore, total, authorStats } and, defensively, a bare array. */
function normalizeFeed(data, requestedPage) {
  if (Array.isArray(data)) {
    return {
      posts: data,
      page: requestedPage,
      hasMore: false,
      total: data.length,
      authorStats: null,
    };
  }
  const posts = Array.isArray(data?.posts) ? data.posts : [];
  return {
    posts,
    page: typeof data?.page === 'number' ? data.page : requestedPage,
    hasMore:
      typeof data?.hasMore === 'boolean' ? data.hasMore : posts.length >= PAGE_LIMIT,
    total: typeof data?.total === 'number' ? data.total : posts.length,
    authorStats: data?.authorStats || null,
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

async function fetchFeedPage(page, sort, { author, tag, q } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_LIMIT),
    sort: sort === 'latest' ? 'latest' : 'foryou',
  });
  if (author) params.set('author', author);
  if (tag) params.set('tag', tag);
  if (q) params.set('q', q);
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
  const [theme, setTheme] = useState(loadInitialTheme);
  const [posts, setPosts] = useState([]);
  const [savedMap, setSavedMap] = useState(loadSavedPosts);
  const [sort, setSort] = useState('foryou');
  const [authorFilter, setAuthorFilter] = useState(null);
  const [authorStats, setAuthorStats] = useState(null);
  const [tagFilter, setTagFilter] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [trending, setTrending] = useState(null);
  const [lightboxPost, setLightboxPost] = useState(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [feedTotal, setFeedTotal] = useState(0);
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
  const [pendingEdits, setPendingEdits] = useState(() => new Set());
  const [pendingCommentDeletes, setPendingCommentDeletes] = useState(() => new Set());

  const stateRef = useRef({});
  const feedSeqRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const pollingRef = useRef(false);
  const refreshingRef = useRef(false);
  const sentinelRef = useRef(null);
  const searchInputRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const composerTextareaRef = useRef(null);
  const toastIdRef = useRef(0);
  const hashHandledRef = useRef(false);
  const pendingLikesRef = useRef(new Set());
  const pendingCommentsRef = useRef(new Set());
  const pendingDeletesRef = useRef(new Set());
  const pendingEditsRef = useRef(new Set());
  const pendingCommentDeletesRef = useRef(new Set());

  useEffect(() => {
    stateRef.current = {
      user,
      posts,
      sort,
      authorFilter,
      tagFilter,
      debouncedQuery,
      page,
      hasMore,
      loadingInitial,
    };
  });

  // Apply theme to <html> and <meta name="theme-color">.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0d0d0c' : '#f7f7f5');
  }, [theme]);

  // Persist saved bookmarks.
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedMap));
    } catch {
      // Ignore quota errors
    }
  }, [savedMap]);

  // Debounce search input.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Exit mobile-only Discover view cleanly if viewport widens to desktop.
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1120 && stateRef.current.sort === 'discover') {
        setSort('foryou');
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Keyboard shortcuts: "/" focuses search, "n" focuses composer.
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) {
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        if (window.innerWidth >= 1120) {
          searchInputRef.current?.focus();
        } else {
          setMobileSearchOpen(true);
          setTimeout(() => mobileSearchRef.current?.focus(), 40);
        }
      } else if (e.key.toLowerCase() === 'n' && stateRef.current.user) {
        e.preventDefault();
        if (stateRef.current.sort === 'saved' || stateRef.current.sort === 'discover') {
          setSort('foryou');
        }
        setAuthorFilter(null);
        setAuthorStats(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => composerTextareaRef.current?.focus(), 140);
      }
    };
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 560);
    };
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const showToast = useCallback((message) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3200);
  }, []);

  const toastError = useCallback(
    (err) => {
      if (err?.status !== 401) {
        showToast(err?.message || 'Something went wrong. Please try again.');
      }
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

  const loadTrending = useCallback(async () => {
    try {
      const data = await api('/posts/trending', { suppressAuthExpired: true });
      if (data && typeof data === 'object') setTrending(data);
    } catch {
      // Non-blocking sidebar data
    }
  }, []);

  useEffect(() => {
    loadTrending();
  }, [loadTrending]);

  // Verify stored session on mount.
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
      const currentSort = stateRef.current.sort;
      if (currentSort === 'saved' || currentSort === 'discover') {
        setLoadingInitial(false);
        setRefreshing(false);
        return;
      }
      if (mode === 'refresh' && refreshingRef.current) return;
      if (mode === 'refresh') refreshingRef.current = true;
      const seq = ++feedSeqRef.current;
      const {
        sort: sortVal,
        authorFilter: authorVal,
        tagFilter: tagVal,
        debouncedQuery: qVal,
      } = stateRef.current;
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
        const data = await fetchFeedPage(1, sortVal, {
          author: authorVal,
          tag: tagVal,
          q: qVal,
        });
        if (seq !== feedSeqRef.current) return;
        setPosts(dedupePosts(data.posts));
        setPage(data.page || 1);
        setHasMore(data.hasMore);
        setFeedTotal(data.total);
        setAuthorStats(authorVal ? data.authorStats : null);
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

  useEffect(() => {
    if (sort === 'saved' || sort === 'discover') {
      setLoadingInitial(false);
      return;
    }
    loadFirstPage('initial');
  }, [sort, authorFilter, tagFilter, debouncedQuery, loadFirstPage]);

  useEffect(() => {
    if (!loadingInitial) {
      setShowWakingHint(false);
      return undefined;
    }
    const timer = setTimeout(() => setShowWakingHint(true), 3000);
    return () => clearTimeout(timer);
  }, [loadingInitial]);

  const loadMore = useCallback(async () => {
    const {
      sort: sortVal,
      authorFilter: authorVal,
      tagFilter: tagVal,
      debouncedQuery: qVal,
      page: currentPage,
      hasMore: more,
      loadingInitial: initial,
    } = stateRef.current;
    if (
      sortVal === 'saved' ||
      sortVal === 'discover' ||
      !more ||
      initial ||
      loadingMoreRef.current
    ) {
      return;
    }
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const seq = feedSeqRef.current;
    try {
      const data = await fetchFeedPage(currentPage + 1, sortVal, {
        author: authorVal,
        tag: tagVal,
        q: qVal,
      });
      if (seq !== feedSeqRef.current) return;
      setPosts((prev) => mergePosts(prev, data.posts));
      setPage(data.page || currentPage + 1);
      setHasMore(data.hasMore);
      setFeedTotal(data.total);
    } catch (err) {
      if (seq === feedSeqRef.current) toastError(err);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [toastError]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || sort === 'saved' || sort === 'discover') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingInitial, posts.length, sort, loadMore]);

  // Poll for newer posts every 30s while visible.
  useEffect(() => {
    const tick = async () => {
      if (document.hidden || pollingRef.current) return;
      const {
        sort: sortVal,
        authorFilter: authorVal,
        tagFilter: tagVal,
        debouncedQuery: qVal,
        posts: current,
        loadingInitial: initial,
      } = stateRef.current;
      if (initial || sortVal === 'saved' || sortVal === 'discover' || qVal) return;
      pollingRef.current = true;
      const seq = feedSeqRef.current;
      try {
        const data = await fetchFeedPage(1, sortVal, {
          author: authorVal,
          tag: tagVal,
        });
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
        // Silent retry next tick
      } finally {
        pollingRef.current = false;
      }
    };
    const interval = setInterval(tick, 30000);
    return () => clearInterval(interval);
  }, [sort, authorFilter, tagFilter, debouncedQuery]);

  // Deep-link #post-<id>: scroll if present, otherwise fetch single post.
  useEffect(() => {
    if (hashHandledRef.current || loadingInitial) return;
    const match = window.location.hash.match(/^#post-([a-fA-F0-9]{24})$/);
    if (!match) {
      hashHandledRef.current = true;
      return;
    }
    const targetId = match[1];
    const el = document.getElementById(`post-${targetId}`);
    if (el) {
      hashHandledRef.current = true;
      el.scrollIntoView({ block: 'center' });
      return;
    }
    hashHandledRef.current = true;
    (async () => {
      try {
        const single = await api(`/posts/${targetId}`, { suppressAuthExpired: true });
        if (single?._id) {
          setPosts((prev) => mergePosts([single], prev));
          setTimeout(() => {
            document.getElementById(`post-${targetId}`)?.scrollIntoView({ block: 'center' });
          }, 80);
        }
      } catch {
        // Post may have been deleted
      }
    })();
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
    if (next === 'foryou' || next === 'latest') {
      setAuthorFilter(null);
      setAuthorStats(null);
    }
    if (next === sort && !authorFilter) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSort(next);
    window.scrollTo({ top: 0 });
  };

  const handleAuthorClick = useCallback((username) => {
    setSort((prev) => (prev === 'saved' || prev === 'discover' ? 'foryou' : prev));
    setAuthorFilter(username || null);
    setMobileSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleTagClick = useCallback((tag) => {
    setSort((prev) => (prev === 'saved' || prev === 'discover' ? 'foryou' : prev));
    setTagFilter(tag || null);
    setMobileSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNewPostClick = () => {
    if (!user) {
      requireAuth();
      return;
    }
    if (sort === 'saved' || sort === 'discover') setSort('foryou');
    setAuthorFilter(null);
    setAuthorStats(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => composerTextareaRef.current?.focus(), 140);
  };

  const handleLogoClick = () => {
    const isHome =
      sort === 'foryou' && !authorFilter && !tagFilter && !searchInput.trim();
    if (isHome) {
      loadFirstPage('refresh');
      loadTrending();
    } else {
      setAuthorFilter(null);
      setAuthorStats(null);
      setTagFilter(null);
      setSearchInput('');
      setDebouncedQuery('');
      setMobileSearchOpen(false);
      setSort('foryou');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewPostsClick = () => {
    setPosts((prev) => mergePosts(pendingNewPosts, prev));
    setPendingNewPosts([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const syncUpdatedPost = useCallback((updated) => {
    if (!updated?._id) return;
    const id = String(updated._id);
    setPosts((prev) => prev.map((p) => (String(p._id) === id ? updated : p)));
    setSavedMap((prev) => (prev[id] ? { ...prev, [id]: updated } : prev));
  }, []);

  const handleToggleSave = useCallback(
    (post) => {
      const id = String(post._id);
      setSavedMap((prev) => {
        if (prev[id]) {
          const next = { ...prev };
          delete next[id];
          showToast('Removed from Saved');
          return next;
        }
        showToast('Saved to bookmarks');
        return { ...prev, [id]: post };
      });
    },
    [showToast],
  );

  const handleCreatePost = async ({ text, image }) => {
    const payload = {};
    if (text) payload.text = text;
    if (image) payload.image = image;
    try {
      const data = await api('/posts', { method: 'POST', body: JSON.stringify(payload) });
      const post = data?.post || data;
      if (post?._id) {
        if (
          sort !== 'saved' &&
          sort !== 'discover' &&
          (!authorFilter || post.username === authorFilter) &&
          !tagFilter &&
          !debouncedQuery
        ) {
          setPosts((prev) => mergePosts([post], prev));
          setFeedTotal((n) => n + 1);
        }
      } else {
        loadFirstPage('refresh');
      }
      loadTrending();
      showToast('Post published');
    } catch (err) {
      toastError(err);
      throw err;
    }
  };

  const handleEditPost = async (post, newText) => {
    const id = String(post._id);
    if (pendingEditsRef.current.has(id)) return;
    addPending(setPendingEdits, pendingEditsRef, id);
    try {
      const updated = await api(`/posts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ text: newText }),
      });
      syncUpdatedPost(updated?.post || updated);
      loadTrending();
      showToast('Post updated');
    } catch (err) {
      toastError(err);
      throw err;
    } finally {
      removePending(setPendingEdits, pendingEditsRef, id);
    }
  };

  const handleLike = async (post, { likeOnly = false } = {}) => {
    if (!user) {
      requireAuth();
      return;
    }
    const id = String(post._id);
    if (pendingLikesRef.current.has(id)) return;
    const current =
      stateRef.current.posts.find((p) => String(p._id) === id) ||
      savedMap[id] ||
      post;
    const currentLikes = Array.isArray(current.likes) ? current.likes : [];
    const currentLikedBy = Array.isArray(current.likedBy) ? current.likedBy : [];
    const alreadyLiked = currentLikes.some((likeId) => idOf(likeId) === String(user.id));
    if (likeOnly && alreadyLiked) return;

    const optimisticLikes = alreadyLiked
      ? currentLikes.filter((likeId) => idOf(likeId) !== String(user.id))
      : [...currentLikes, user.id];
    const optimisticLikedBy = alreadyLiked
      ? currentLikedBy.filter((u) => u !== user.username)
      : [user.username, ...currentLikedBy.filter((u) => u !== user.username)];

    syncUpdatedPost({
      ...current,
      likes: optimisticLikes,
      likedBy: optimisticLikedBy,
    });

    addPending(setPendingLikes, pendingLikesRef, id);
    try {
      const data = await api(`/posts/${id}/like`, { method: 'POST' });
      const updated = data?.post || data;
      if (updated?._id) syncUpdatedPost(updated);
      loadTrending();
    } catch (err) {
      syncUpdatedPost({ ...current, likes: currentLikes, likedBy: currentLikedBy });
      toastError(err);
    } finally {
      removePending(setPendingLikes, pendingLikesRef, id);
    }
  };

  const handleComment = async (post, text) => {
    if (!user) {
      requireAuth();
      throw new Error('Log in to reply');
    }
    const id = String(post._id);
    if (pendingCommentsRef.current.has(id)) throw new Error('Reply already sending');
    addPending(setPendingComments, pendingCommentsRef, id);
    try {
      const data = await api(`/posts/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      const updated = data?.post || data;
      if (updated?._id && Array.isArray(updated.comments)) {
        syncUpdatedPost(updated);
      }
      loadTrending();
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
      setFeedTotal((n) => Math.max(0, n - 1));
      setSavedMap((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
      loadTrending();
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
      const data = await api(`/posts/${postId}/comments/${commentId}`, {
        method: 'DELETE',
      });
      const updated = data?.post || data;
      if (updated?._id && Array.isArray(updated.comments)) {
        syncUpdatedPost(updated);
      }
      loadTrending();
      showToast('Reply deleted');
    } catch (err) {
      toastError(err);
    } finally {
      removePending(setPendingCommentDeletes, pendingCommentDeletesRef, commentId);
    }
  };

  const savedPosts = useMemo(
    () =>
      Object.values(savedMap).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [savedMap],
  );
  const savedCount = savedPosts.length;
  const displayedPosts = sort === 'saved' ? savedPosts : posts;
  const hasActiveFilters = Boolean(authorFilter || tagFilter || debouncedQuery);

  const authorRank = useMemo(() => {
    if (!authorFilter || !trending?.authors?.length) return null;
    const idx = trending.authors.findIndex(
      (a) => a.username.toLowerCase() === authorFilter.toLowerCase(),
    );
    return idx >= 0 ? idx + 1 : null;
  }, [authorFilter, trending]);

  // Header title & subtitle derived strictly from current view.
  const isFilteredView =
    sort !== 'saved' && sort !== 'discover' && Boolean(authorFilter || tagFilter || debouncedQuery);
  let streamTitle = 'For You';
  let streamSub = '';
  if (sort === 'latest') {
    streamTitle = 'Latest';
    streamSub = feedTotal > 0 ? `${feedTotal} posts` : '';
  } else if (sort === 'saved') {
    streamTitle = 'Saved';
    streamSub = savedCount > 0 ? `${savedCount} bookmarked` : '';
  } else if (sort === 'discover') {
    streamTitle = 'Discover';
  } else if (authorFilter) {
    streamTitle = `@${authorFilter}`;
    streamSub = authorStats ? `${authorStats.postCount} posts` : '';
  } else if (tagFilter) {
    streamTitle = `#${tagFilter}`;
    streamSub = !loadingInitial ? `${feedTotal} matching` : '';
  } else if (debouncedQuery) {
    streamTitle = `"${debouncedQuery}"`;
    streamSub = !loadingInitial ? `${feedTotal} results` : '';
  } else if (feedTotal > 0) {
    streamSub = `${feedTotal} posts`;
  }

  const handleToggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const handleSearchInput = (val) => {
    setSearchInput(val);
    if (sort === 'saved' || sort === 'discover') setSort('foryou');
  };

  return (
    <div className="app">
      <MobileTopHeader
        user={user}
        theme={theme}
        searchOpen={mobileSearchOpen}
        onLogoClick={handleLogoClick}
        onToggleSearch={() => {
          setMobileSearchOpen((open) => {
            const next = !open;
            if (next) setTimeout(() => mobileSearchRef.current?.focus(), 40);
            return next;
          });
        }}
        onToggleTheme={handleToggleTheme}
        onLoginClick={() => openAuth('login')}
        onProfileClick={() => user && handleAuthorClick(user.username)}
        onLogout={handleLogout}
      />

      {mobileSearchOpen && (
        <div className="mobile-search-drawer">
          <div className="search-field">
            <SearchIcon className="icon icon-sm search-field-icon" />
            <input
              ref={mobileSearchRef}
              type="search"
              value={searchInput}
              onChange={(e) => handleSearchInput(e.target.value)}
              placeholder="Search posts, #tags, @users"
              aria-label="Search posts"
            />
            {searchInput && (
              <button
                type="button"
                className="search-field-clear"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
              >
                <CloseIcon className="icon icon-xs" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="workspace">
        <NavRail
          user={user}
          sort={sort}
          authorFilter={authorFilter}
          savedCount={savedCount}
          theme={theme}
          onSortChange={handleSortChange}
          onLogoClick={handleLogoClick}
          onProfileClick={() => user && handleAuthorClick(user.username)}
          onNewPostClick={handleNewPostClick}
          onLoginClick={() => openAuth('login')}
          onLogout={handleLogout}
          onToggleTheme={handleToggleTheme}
        />

        <main className="stream" aria-label="Feed stream">
          <header className="stream-header">
            <div className="stream-header-left">
              {isFilteredView && (
                <button
                  type="button"
                  className="icon-btn header-back-btn"
                  onClick={handleLogoClick}
                  aria-label="Back to main feed"
                >
                  <ArrowLeftIcon className="icon icon-sm" />
                </button>
              )}
              <div className="stream-heading-group">
                <h1 className="stream-title">{streamTitle}</h1>
                {streamSub && <span className="stream-sub">{streamSub}</span>}
              </div>
            </div>

            <div className="stream-header-actions">
              <button
                type="button"
                className={
                  mobileSearchOpen
                    ? 'icon-btn tablet-search-btn active'
                    : 'icon-btn tablet-search-btn'
                }
                onClick={() => {
                  setMobileSearchOpen((open) => {
                    const next = !open;
                    if (next) setTimeout(() => mobileSearchRef.current?.focus(), 40);
                    return next;
                  });
                }}
                aria-label="Toggle search"
                aria-pressed={mobileSearchOpen}
                title="Search (/)"
              >
                <SearchIcon className="icon icon-sm" />
              </button>

              {sort !== 'saved' && sort !== 'discover' && (
                <button
                  type="button"
                  className="icon-btn refresh-trigger"
                  disabled={refreshing || loadingInitial}
                  onClick={() => {
                    loadFirstPage('refresh');
                    loadTrending();
                  }}
                  aria-label="Refresh feed"
                  title="Refresh feed"
                >
                  <RefreshIcon className={refreshing ? 'icon icon-sm spin' : 'icon icon-sm'} />
                </button>
              )}
            </div>
          </header>

          {mobileSearchOpen && (
            <div className="tablet-search-drawer">
              <div className="search-field">
                <SearchIcon className="icon icon-sm search-field-icon" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  placeholder="Search posts, #tags, @users"
                  aria-label="Search posts"
                  autoFocus
                />
                {searchInput && (
                  <button
                    type="button"
                    className="search-field-clear"
                    onClick={() => setSearchInput('')}
                    aria-label="Clear search"
                  >
                    <CloseIcon className="icon icon-xs" />
                  </button>
                )}
              </div>
            </div>
          )}

          {pendingNewPosts.length > 0 && sort !== 'saved' && sort !== 'discover' && (
            <button
              type="button"
              className="new-posts-pill"
              onClick={handleNewPostsClick}
            >
              <ArrowUpIcon className="icon icon-xs" />
              <span>
                {pendingNewPosts.length} new{' '}
                {pendingNewPosts.length === 1 ? 'post' : 'posts'}
              </span>
            </button>
          )}

          {sort === 'discover' ? (
            <section className="mobile-discover-view">
              <DiscoverContent
                searchQuery={searchInput}
                onSearchChange={handleSearchInput}
                trending={trending}
                activeTag={tagFilter}
                activeAuthor={authorFilter}
                onTagClick={handleTagClick}
                onAuthorClick={handleAuthorClick}
                refreshing={refreshing}
                compact
                showSearchShortcut={false}
              />
            </section>
          ) : (
            <>
              {sort !== 'saved' && !authorFilter && !tagFilter && !debouncedQuery && (
                <Composer
                  user={user}
                  onCreate={handleCreatePost}
                  onRequireAuth={requireAuth}
                  onOpenRegister={() => openAuth('register')}
                  showToast={showToast}
                  textareaRef={composerTextareaRef}
                />
              )}

              {authorFilter && sort !== 'saved' && (
                <section className="profile-header" aria-label={`Profile @${authorFilter}`}>
                  <Avatar username={authorFilter} size="avatar-lg" />
                  <div className="profile-header-info">
                    <div className="profile-name-row">
                      <span className="profile-handle">@{authorFilter}</span>
                      {authorRank && authorRank <= 3 && (
                        <span className="rank-chip">#{authorRank} voice</span>
                      )}
                    </div>
                    <p className="profile-stats-line">
                      {authorStats
                        ? `${authorStats.postCount} ${authorStats.postCount === 1 ? 'post' : 'posts'} · ${authorStats.totalLikes} ${authorStats.totalLikes === 1 ? 'like' : 'likes'} · ${authorStats.totalComments} ${authorStats.totalComments === 1 ? 'reply' : 'replies'}`
                        : 'Loading profile stats…'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-quiet btn-xs"
                    onClick={() => {
                      setAuthorFilter(null);
                      setAuthorStats(null);
                    }}
                  >
                    Clear
                  </button>
                </section>
              )}

              {showWakingHint && loadingInitial && sort !== 'saved' && (
                <p className="waking-banner">
                  Waking up the server — this can take a few seconds on first load.
                </p>
              )}

              {feedError && !loadingInitial && sort !== 'saved' && (
                <div className="empty-state" role="alert">
                  <p>{feedError}</p>
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    disabled={refreshing}
                    onClick={() => loadFirstPage('initial')}
                  >
                    Try again
                  </button>
                </div>
              )}

              {loadingInitial && sort !== 'saved' ? (
                <div className="post-list" aria-label="Loading posts">
                  <SkeletonCard withImage />
                  <SkeletonCard />
                  <SkeletonCard withImage />
                </div>
              ) : (
                <>
                  {displayedPosts.length === 0 && !feedError ? (
                    <div className="empty-state">
                      {sort === 'saved' && (
                        <span className="empty-icon" aria-hidden="true">
                          <BookmarkIcon />
                        </span>
                      )}
                      <p>
                        {sort === 'saved'
                          ? 'No saved posts yet. Tap the bookmark icon on any post to keep it here.'
                          : debouncedQuery
                            ? `No posts matching "${debouncedQuery}".`
                            : tagFilter
                              ? `No posts tagged #${tagFilter} yet.`
                              : authorFilter
                                ? `No posts by @${authorFilter} yet.`
                                : 'No posts yet. Be the first to share something.'}
                      </p>
                      {(hasActiveFilters || sort === 'saved') && (
                        <button
                          type="button"
                          className="btn btn-quiet btn-sm"
                          onClick={handleLogoClick}
                        >
                          Back to feed
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="post-list">
                      {displayedPosts.map((post) => (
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
                          onLike={handleLike}
                          onEdit={handleEditPost}
                          onDelete={handleDeletePost}
                          onToggleSave={handleToggleSave}
                          onComment={handleComment}
                          onDeleteComment={handleDeleteComment}
                          onAuthorClick={handleAuthorClick}
                          onTagClick={handleTagClick}
                          onImageClick={setLightboxPost}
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
                  {displayedPosts.length > 0 &&
                    !hasMore &&
                    !loadingMore &&
                    sort !== 'saved' && (
                      <p className="feed-end">You&apos;re all caught up.</p>
                    )}
                </>
              )}
            </>
          )}
        </main>

        <Sidebar
          searchInputRef={searchInputRef}
          searchQuery={searchInput}
          onSearchChange={handleSearchInput}
          trending={trending}
          activeTag={tagFilter}
          activeAuthor={authorFilter}
          onTagClick={handleTagClick}
          onAuthorClick={handleAuthorClick}
          refreshing={refreshing}
          hasUser={Boolean(user)}
        />
      </div>

      <MobileBottomNav
        sort={sort}
        savedCount={savedCount}
        onSortChange={handleSortChange}
      />

      {showBackToTop && (
        <button
          type="button"
          className="back-to-top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          title="Back to top"
        >
          <ArrowUpIcon className="icon icon-sm" />
        </button>
      )}

      {lightboxPost && (
        <ImageLightbox post={lightboxPost} onClose={() => setLightboxPost(null)} />
      )}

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
