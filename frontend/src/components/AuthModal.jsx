import { useEffect, useRef, useState } from 'react';

const USERNAME_RE = /^[A-Za-z0-9_.]{2,30}$/;

function EyeIcon({ off }) {
  return off ? (
    <svg
      className="icon icon-sm"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="m1 1 22 22" />
    </svg>
  ) : (
    <svg
      className="icon icon-sm"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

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
  const [showPassword, setShowPassword] = useState(false);
  const firstFieldRef = useRef(null);
  const isLogin = mode === 'login';

  useEffect(() => {
    firstFieldRef.current?.focus();
    setShowPassword(false);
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

  const usernameTrimmed = form.username.trim();
  const usernameInvalid =
    !isLogin && usernameTrimmed.length > 0 && !USERNAME_RE.test(usernameTrimmed);
  const passwordTooShort =
    !isLogin && form.password.length > 0 && form.password.length < 8;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={isLogin ? 'Log in' : 'Create account'}
      >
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
          {isLogin
            ? 'Log in to post, like, bookmark, and comment.'
            : 'Join 3W Social to share updates with the community.'}
        </p>

        <form className="auth-form" onSubmit={onSubmit}>
          {!isLogin && (
            <label className="field">
              <span>Username</span>
              <input
                ref={firstFieldRef}
                type="text"
                placeholder="alex_dev"
                autoComplete="username"
                value={form.username}
                onChange={set('username')}
                disabled={submitting}
                required
              />
              {usernameInvalid && (
                <span className="field-hint error">
                  2–30 chars: letters, numbers, dots, or underscores
                </span>
              )}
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
            <div className="password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder={isLogin ? '••••••••' : 'At least 8 characters'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={form.password}
                onChange={set('password')}
                disabled={submitting}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                <EyeIcon off={showPassword} />
              </button>
            </div>
            {passwordTooShort && (
              <span className="field-hint error">
                Password must be at least 8 characters
              </span>
            )}
          </label>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting || usernameInvalid || passwordTooShort}
          >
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
