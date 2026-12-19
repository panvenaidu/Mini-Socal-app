const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

const TIMEOUT_MS = 20000;

/**
 * Fetch wrapper for the 3W API.
 *
 * - Strips trailing slashes from VITE_API_URL so paths never double up.
 * - Aborts after 20s with a friendly "server waking up" message.
 * - On a 401 for an authenticated request, clears the stored session and
 *   dispatches a window 'auth-expired' event so the app can log out.
 *   Pass `suppressAuthExpired: true` for login/register/session-verify
 *   calls, where a 401 is an expected answer rather than an expiry.
 * - Parses JSON safely and throws an Error carrying the server message.
 */
export async function api(path, options = {}) {
  const { suppressAuthExpired = false, signal: callerSignal, headers, ...rest } = options;
  const token = localStorage.getItem('token');

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);

  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  }

  let res;
  try {
    res = await fetch(`${API}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        ...(rest.body != null ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch (err) {
    if (timedOut) {
      throw new Error(
        'Request timed out — the server may be waking up. Please wait a moment and try again.',
      );
    }
    if (err?.name === 'AbortError') throw err;
    throw new Error('Could not reach the server. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
    if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
  }

  const raw = await res.text().catch(() => '');
  let data = {};
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = {};
    }
  }

  if (!res.ok) {
    if (res.status === 401 && token && !suppressAuthExpired) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new CustomEvent('auth-expired'));
    }
    const message =
      (data && (data.message || data.error)) || `Request failed (${res.status}). Please try again.`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return data;
}
