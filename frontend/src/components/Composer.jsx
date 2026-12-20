import { useRef, useState } from 'react';
import { Avatar } from '../utils/avatar';
import { prepareImageFile } from '../utils/imageCompress';

export { Avatar };

const MAX_TEXT = 1000;

function ImageIcon() {
  return (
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
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-5-5L5 21" />
    </svg>
  );
}

function LinkIcon() {
  return (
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
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function CharRing({ count, max }) {
  const ratio = Math.min(1, count / max);
  const r = 9;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - ratio);
  const remaining = max - count;
  const tone =
    remaining <= 50 ? 'danger' : remaining <= 150 ? 'warn' : 'normal';

  return (
    <span
      className={`char-ring-wrap ${tone}`}
      title={`${count} / ${max} characters`}
      aria-label={`${count} of ${max} characters`}
    >
      {remaining <= 150 && <span className="char-remaining">{remaining}</span>}
      <svg className="char-ring" viewBox="0 0 24 24" aria-hidden="true">
        <circle className="char-ring-bg" cx="12" cy="12" r={r} />
        <circle
          className="char-ring-fill"
          cx="12"
          cy="12"
          r={r}
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
    </span>
  );
}

export default function Composer({
  user,
  onCreate,
  onRequireAuth,
  showToast,
  textareaRef,
}) {
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [previewErrorSrc, setPreviewErrorSrc] = useState('');
  const fileRef = useRef(null);

  if (!user) {
    return (
      <button
        type="button"
        className="card composer-teaser"
        onClick={onRequireAuth}
      >
        <span className="composer-teaser-dot" aria-hidden="true">
          +
        </span>
        <span className="composer-teaser-text">
          Join 3W Social to share posts, photos, likes, and comments
        </span>
        <span className="btn btn-primary btn-small">Log in</span>
      </button>
    );
  }

  const isOpen = expanded || text.length > 0 || image.length > 0 || showUrlField;
  const canSubmit =
    !submitting &&
    !processingImage &&
    (text.trim().length > 0 || image.trim().length > 0);
  const showPreview = image.trim().length > 0 && previewErrorSrc !== image;

  const resetFileInput = () => {
    if (fileRef.current) fileRef.current.value = '';
  };

  const clearImage = () => {
    setImage('');
    setPreviewErrorSrc('');
    resetFileInput();
  };

  const handleImageFile = async (file) => {
    if (!file) return;
    setProcessingImage(true);
    setExpanded(true);
    try {
      const { dataUrl, compressed } = await prepareImageFile(file);
      setImage(dataUrl);
      setShowUrlField(false);
      setPreviewErrorSrc('');
      if (compressed) showToast('Image optimized for fast upload');
    } catch (err) {
      showToast(err?.message || 'Could not process that image.');
    } finally {
      setProcessingImage(false);
      resetFileInput();
    }
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
  };

  const onPaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type?.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          handleImageFile(file);
          return;
        }
      }
    }
  };

  const onDragOver = (e) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      if (!dragging) setDragging(true);
    }
  };

  const onDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragging(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleImageFile(file);
  };

  const submit = async (e) => {
    e?.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await onCreate({ text: text.trim(), image: image.trim() });
      setText('');
      setImage('');
      setShowUrlField(false);
      setPreviewErrorSrc('');
      setExpanded(false);
      resetFileInput();
    } catch {
      // App already surfaced the error as a toast; keep the draft intact.
    } finally {
      setSubmitting(false);
    }
  };

  const onKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canSubmit) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <form
      className={dragging ? 'card composer composer-dragging' : 'card composer'}
      onSubmit={submit}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="composer-main">
        <Avatar username={user.username} />
        <textarea
          ref={textareaRef}
          className="composer-text"
          placeholder={`What's happening, @${user.username}? Use #tags or paste an image`}
          value={text}
          maxLength={MAX_TEXT}
          rows={isOpen ? 3 : 1}
          disabled={submitting}
          onFocus={() => setExpanded(true)}
          onChange={(e) => setText(e.target.value)}
          onPaste={onPaste}
          onKeyDown={onKeyDown}
          aria-label="Post text"
        />
      </div>

      {dragging && (
        <div className="drop-overlay" aria-hidden="true">
          Drop image to attach
        </div>
      )}

      {showPreview && (
        <div className="composer-preview">
          <img
            src={image}
            alt="Post preview"
            onError={() => setPreviewErrorSrc(image)}
          />
          <button
            type="button"
            className="preview-remove"
            onClick={clearImage}
            disabled={submitting}
            aria-label="Remove image"
          >
            ×
          </button>
        </div>
      )}

      {isOpen && showUrlField && !image.startsWith('data:') && (
        <input
          className="composer-image-url"
          type="text"
          inputMode="url"
          placeholder="Paste https:// image URL…"
          value={image}
          disabled={submitting}
          onChange={(e) => {
            setImage(e.target.value);
            setPreviewErrorSrc('');
          }}
          aria-label="Image URL"
        />
      )}

      {isOpen && (
        <div className="composer-actions">
          <label
            className={`btn btn-ghost btn-small upload-btn${submitting || processingImage ? ' disabled' : ''}`}
            title="Upload photo (auto-optimized)"
          >
            <ImageIcon />
            <span>{processingImage ? 'Optimizing…' : 'Photo'}</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              disabled={submitting || processingImage}
              onChange={onFile}
            />
          </label>

          <button
            type="button"
            className={
              showUrlField
                ? 'btn btn-ghost btn-small active-toggle'
                : 'btn btn-ghost btn-small'
            }
            disabled={submitting}
            onClick={() => setShowUrlField((v) => !v)}
            title="Attach image via https URL"
          >
            <LinkIcon />
            <span>URL</span>
          </button>

          <div className="composer-right">
            {text.length > 0 && <CharRing count={text.length} max={MAX_TEXT} />}
            <button
              type="submit"
              className="btn btn-primary btn-small"
              disabled={!canSubmit}
              title="Publish (⌘/Ctrl + Enter)"
            >
              {submitting ? 'Posting…' : 'Post'}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
