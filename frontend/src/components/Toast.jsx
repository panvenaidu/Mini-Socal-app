import { CheckIcon } from './Icons';

export default function Toast({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="toast" role="status">
          <CheckIcon className="icon icon-xs toast-icon" />
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
