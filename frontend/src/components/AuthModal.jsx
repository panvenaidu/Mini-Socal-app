import { useEffect, useRef } from 'react';

export default function AuthModal({
  mode,
  form,
  error,
  submitting,
  onModeChange,
  onFormChange,
  onSubmit,
  onClose,
}) {
  const firstFieldRef = useRef(null);
  const isLogin = mode === 'login';

  useEffect(() => {
    firstFieldRef.current?.focus();
  }, [mode]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, submitting]);

  const set = (field) => (e) => onFormChange({ ...form, [field]: e.target.value });

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={isLogin ? 'Log in' : 'Create account'}>
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close"
        >
          ×
        </button>
        <span className="brand-mark brand-mark-large">3W</span>
        <h2>{isLogin ? 'Welcome back' : 'Create your account'}</h2>
        <p className="modal-sub">
          {isLogin ? 'Log in to post, like and comment.' : 'Join 3W Social to post, like and comment.'}
        </p>

        <form className="auth-form" onSubmit={onSubmit}>
          {!isLogin && (
            <label className="field">
              <span>Username</span>
              <input
                ref={firstFieldRef}
                type="text"
                placeholder="username"
                autoComplete="username"
                value={form.username}
                onChange={set('username')}
                disabled={submitting}
                required
              />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input
              ref={isLogin ? firstFieldRef : undefined}
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={form.email}
              onChange={set('email')}
              disabled={submitting}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              placeholder="••••••••"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={form.password}
              onChange={set('password')}
              disabled={submitting}
              required
            />
          </label>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting
              ? isLogin
                ? 'Logging in…'
                : 'Creating account…'
              : isLogin
                ? 'Log in'
                : 'Create account'}
          </button>
        </form>

        <p className="modal-switch">
          {isLogin ? 'New here?' : 'Already have an account?'}{' '}
          <button
            type="button"
            className="link-btn"
            disabled={submitting}
            onClick={() => onModeChange(isLogin ? 'register' : 'login')}
          >
            {isLogin ? 'Create account' : 'Log in'}
          </button>
        </p>
      </div>
    </div>
  );
}
