import { useRef, useState } from 'react';
import { Avatar } from '../utils/avatar';
import { prepareImageFile } from '../utils/imageCompress';
import { CloseIcon, ImageIcon, LinkIcon } from './Icons';

export { Avatar };

const MAX_TEXT = 1000;

function CharRing({ count, max }) {
  const ratio = Math.min(1, count / max);
  const r = 8.5;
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
      <svg className="char-ring" viewBox="0 0 22 22" aria-hidden="true">
        <circle className="char-ring-bg" cx="11" cy="11" r={r} />
        <circle
          className="char-ring-fill"
          cx="11"
          cy="11"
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
  onOpenRegister,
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
      <div className="guest-invite">
        <p className="guest-invite-copy">
          Share updates, photos, and replies with the community.
        </p>
        <div className="guest-invite-actions">
          <button
            type="button"
            className="btn btn-accent btn-sm"
            onClick={onOpenRegister || onRequireAuth}
          >
            Join
          </button>
        </div>
      </div>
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
      className={dragging ? 'composer dragging' : 'composer'}
      onSubmit={submit}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="composer-gutter">
        <Avatar username={user.username} src={user.avatar} />
      </div>

      <div className="composer-body">
        <textarea
          ref={textareaRef}
          className="composer-input"
          placeholder={`Write a note, @${user.username}…`}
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

        {dragging && (
          <div className="drop-zone" aria-hidden="true">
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
              <CloseIcon className="icon icon-xs" />
            </button>
          </div>
        )}

        {previewErrorSrc === image && image.trim().length > 0 && (
          <p className="composer-url-error">
            That image URL could not be loaded. Check the link and try again.
          </p>
        )}

        {isOpen && showUrlField && !image.startsWith('data:') && (
          <input
            className="composer-url-input"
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
          <div className="composer-bar">
            <div className="composer-tools">
              <label
                className={`tool-btn${submitting || processingImage ? ' disabled' : ''}`}
                title="Upload photo (auto-optimized, max 2 MB)"
              >
                <ImageIcon className="icon icon-sm" />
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
                className={showUrlField ? 'tool-btn active' : 'tool-btn'}
                disabled={submitting}
                onClick={() => setShowUrlField((v) => !v)}
                title="Attach image via https URL"
              >
                <LinkIcon className="icon icon-sm" />
                <span>Link</span>
              </button>
            </div>

            <div className="composer-submit-group">
              {text.length > 0 && <CharRing count={text.length} max={MAX_TEXT} />}
              <button
                type="submit"
                className="btn btn-accent btn-sm"
                disabled={!canSubmit}
                title="Publish (⌘/Ctrl + Enter)"
              >
                {submitting ? 'Posting…' : 'Post'}
              </button>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
