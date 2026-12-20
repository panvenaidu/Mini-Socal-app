import { CheckIcon, InfoIcon } from './Icons';

export default function Toast({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast${toast.tone === 'error' ? ' toast-error' : ''}`} role="status">
          {toast.tone === 'error' ? (
            <InfoIcon className="icon icon-xs toast-icon-error" />
          ) : (
            <CheckIcon className="icon icon-xs toast-icon" />
          )}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
