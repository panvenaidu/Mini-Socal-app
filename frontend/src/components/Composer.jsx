import { useRef, useState } from 'react';

const MAX_TEXT = 1000;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function Avatar({ username, size = '' }) {
  const initial = (username || '?').trim().charAt(0).toUpperCase() || '?';
  return (
    <span className={`avatar ${size}`} aria-hidden="true">
      {initial}
    </span>
  );
}

export default function Composer({ user, onCreate, onRequireAuth, showToast }) {
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [previewErrorSrc, setPreviewErrorSrc] = useState('');
  const fileRef = useRef(null);

  if (!user) {
    return (
      <button type="button" className="card composer-teaser" onClick={onRequireAuth}>
        <Avatar username="?" />
        <span className="composer-teaser-text">Log in to post</span>
        <span className="btn btn-primary btn-small">Log in</span>
      </button>
    );
  }

  const isOpen = expanded || text.length > 0 || image.length > 0;
  const canSubmit = !submitting && (text.trim().length > 0 || image.trim().length > 0);
  const showPreview = image.trim().length > 0 && previewErrorSrc !== image;

  const resetFileInput = () => {
    if (fileRef.current) fileRef.current.value = '';
  };

  const clearImage = () => {
    setImage('');
    setPreviewErrorSrc('');
    resetFileInput();
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please choose an image file.');
      resetFileInput();
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showToast('Image must be 2 MB or smaller.');
      resetFileInput();
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImage(typeof reader.result === 'string' ? reader.result : '');
      setPreviewErrorSrc('');
      resetFileInput();
    };
    reader.onerror = () => {
      showToast('Could not read that image. Please try another.');
      resetFileInput();
    };
    reader.readAsDataURL(file);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await onCreate({ text: text.trim(), image: image.trim() });
      setText('');
      setImage('');
      setPreviewErrorSrc('');
      setExpanded(false);
      resetFileInput();
    } catch {
      // App already surfaced the error as a toast; keep the draft intact.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card composer" onSubmit={submit}>
      <div className="composer-main">
        <Avatar username={user.username} />
        <textarea
          className="composer-text"
          placeholder={`What's happening, @${user.username}?`}
          value={text}
          maxLength={MAX_TEXT}
          rows={isOpen ? 3 : 1}
          disabled={submitting}
          onFocus={() => setExpanded(true)}
          onChange={(e) => setText(e.target.value)}
          aria-label="Post text"
        />
      </div>

      {showPreview && (
        <div className="composer-preview">
          <img src={image} alt="Post preview" onError={() => setPreviewErrorSrc(image)} />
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

      {isOpen && (
        <>
          <input
            className="composer-image-url"
            type="text"
            inputMode="url"
            placeholder="Image URL (optional)"
            value={image.startsWith('data:') ? '' : image}
            disabled={submitting}
            onChange={(e) => {
              setImage(e.target.value);
              setPreviewErrorSrc('');
            }}
            aria-label="Image URL"
          />
          <div className="composer-actions">
            <label className={`btn btn-ghost btn-small upload-btn${submitting ? ' disabled' : ''}`}>
              Upload image
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                disabled={submitting}
                onChange={onFile}
              />
            </label>
            <span className="char-count" aria-label={`${text.length} of ${MAX_TEXT} characters`}>
              {text.length}/{MAX_TEXT}
            </span>
            <button type="submit" className="btn btn-primary btn-small" disabled={!canSubmit}>
              {submitting ? 'Posting…' : 'Post'}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
