import { useEffect, useRef, useState } from 'react';
import { Avatar, coverTone } from '../utils/avatar';
import { prepareProfileImage } from '../utils/imageCompress';
import { CameraIcon, CloseIcon } from './Icons';

const MAX_NAME = 50;
const MAX_BIO = 280;
const MAX_LOCATION = 60;
const MAX_WEBSITE = 180;

export default function EditProfileModal({ user, onSave, onClose, showToast }) {
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [location, setLocation] = useState(user?.location || '');
  const [website, setWebsite] = useState(user?.website || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [coverImage, setCoverImage] = useState(user?.coverImage || '');
  const [processing, setProcessing] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, saving]);

  const handleFile = async (file, kind) => {
    if (!file) return;
    setProcessing(kind);
    setError('');
    try {
      const dataUrl =
        kind === 'avatar'
          ? await prepareProfileImage(file, { maxDimension: 420, maxBytes: 420 * 1024 })
          : await prepareProfileImage(file, { maxDimension: 1280, maxBytes: 900 * 1024 });
      if (kind === 'avatar') setAvatar(dataUrl);
      else setCoverImage(dataUrl);
      showToast?.(kind === 'avatar' ? 'Photo ready — save to apply' : 'Cover ready — save to apply');
    } catch (err) {
      setError(err?.message || 'Could not process that image.');
    } finally {
      setProcessing('');
      if (kind === 'avatar' && avatarInputRef.current) avatarInputRef.current.value = '';
      if (kind === 'cover' && coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || processing) return;

    const cleanWebsite = website.trim();
    if (cleanWebsite && !/^https:\/\/\S+\.\S+/i.test(cleanWebsite)) {
      setError('Website must start with https:// (for example https://example.com).');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        displayName: displayName.trim(),
        bio: bio.trim(),
        location: location.trim(),
        website: cleanWebsite,
        avatar,
        coverImage,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        className="modal modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
      >
        <div className="edit-modal-head">
          <h2 id="edit-profile-title" className="edit-modal-title">
            Edit profile
          </h2>
          <button
            type="button"
            className="modal-close-inline"
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
          >
            <CloseIcon className="icon icon-sm" />
          </button>
        </div>

        <form className="edit-profile-form" onSubmit={handleSubmit}>
          {/* Cover + Avatar live preview */}
          <div className="edit-media-stage">
            <div
              className="edit-cover-box"
              style={!coverImage ? { backgroundColor: coverTone(user?.username) } : undefined}
            >
              {coverImage && <img src={coverImage} alt="Cover preview" />}
              <div className="edit-cover-actions">
                <label className={`edit-media-pill${processing ? ' disabled' : ''}`}>
                  <CameraIcon className="icon icon-xs" />
                  <span>{processing === 'cover' ? 'Optimizing…' : coverImage ? 'Change cover' : 'Add cover'}</span>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    disabled={saving || Boolean(processing)}
                    onChange={(e) => handleFile(e.target.files?.[0], 'cover')}
                  />
                </label>
                {coverImage && (
                  <button
                    type="button"
                    className="edit-media-pill danger"
                    disabled={saving}
                    onClick={() => setCoverImage('')}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="edit-avatar-row">
              <div className="edit-avatar-frame">
                <Avatar username={user?.username} src={avatar} size="avatar-xl" />
                <label
                  className={`edit-avatar-overlay${processing ? ' disabled' : ''}`}
                  title="Change profile photo"
                  aria-label="Upload profile photo"
                >
                  <CameraIcon className="icon icon-sm" />
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    disabled={saving || Boolean(processing)}
                    onChange={(e) => handleFile(e.target.files?.[0], 'avatar')}
                  />
                </label>
              </div>
              {avatar && (
                <button
                  type="button"
                  className="text-link edit-avatar-remove"
                  disabled={saving}
                  onClick={() => setAvatar('')}
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>

          <div className="edit-profile-fields">
            <label className="field">
              <span className="field-row">
                <span>Display name</span>
                <span className="field-count">
                  {displayName.length}/{MAX_NAME}
                </span>
              </span>
              <input
                type="text"
                value={displayName}
                maxLength={MAX_NAME}
                placeholder="Your full name"
                disabled={saving}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-row">
                <span>About / Bio</span>
                <span className="field-count">
                  {bio.length}/{MAX_BIO}
                </span>
              </span>
              <textarea
                className="field-textarea"
                rows={3}
                value={bio}
                maxLength={MAX_BIO}
                placeholder="Tell the community what you build, shoot, or care about…"
                disabled={saving}
                onChange={(e) => setBio(e.target.value)}
              />
            </label>

            <div className="edit-profile-grid">
              <label className="field">
                <span>Location</span>
                <input
                  type="text"
                  value={location}
                  maxLength={MAX_LOCATION}
                  placeholder="City, Country"
                  disabled={saving}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </label>

              <label className="field">
                <span>Website</span>
                <input
                  type="url"
                  value={website}
                  maxLength={MAX_WEBSITE}
                  placeholder="https://yoursite.com"
                  disabled={saving}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </label>
            </div>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div className="edit-modal-footer">
              <button
                type="button"
                className="btn btn-quiet btn-sm"
                disabled={saving}
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-accent btn-sm"
                disabled={saving || Boolean(processing)}
              >
                {saving ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
