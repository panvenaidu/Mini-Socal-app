import { useEffect, useRef, useState } from 'react';
import { BrandMark, CloseIcon, EyeIcon } from './Icons';

const USERNAME_RE = /^[A-Za-z0-9_.]{2,30}$/;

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
        aria-labelledby="auth-modal-title"
      >
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close dialog"
        >
          <CloseIcon className="icon icon-sm" />
        </button>

        <div className="modal-brand">
          <BrandMark size={38} />
        </div>

        <h2 id="auth-modal-title" className="modal-title">
          {isLogin ? 'Welcome back' : 'Create an account'}
        </h2>
        <p className="modal-sub">
          {isLogin
            ? 'Sign in to post updates, like, save, and reply.'
            : 'Pick a handle to join the 3W Social community.'}
        </p>

        <div className="auth-switch" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={isLogin}
            className={isLogin ? 'auth-switch-tab active' : 'auth-switch-tab'}
            disabled={submitting}
            onClick={() => onModeChange('login')}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isLogin}
            className={!isLogin ? 'auth-switch-tab active' : 'auth-switch-tab'}
            disabled={submitting}
            onClick={() => onModeChange('register')}
          >
            Create account
          </button>
        </div>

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
                  Use 2–30 letters, numbers, dots, or underscores.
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
                placeholder={isLogin ? 'Enter password' : 'At least 8 characters'}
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
                <EyeIcon off={showPassword} className="icon icon-sm" />
              </button>
            </div>
            {passwordTooShort && (
              <span className="field-hint error">
                Password must be at least 8 characters.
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
            className="btn btn-accent btn-block"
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
      </div>
    </div>
  );
}
