const DATA_IMAGE_REGEX =
  /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isPrivateHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  return (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(host) ||
    host === '::1' ||
    host.startsWith('[')
  );
}

function isSafeHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !isPrivateHost(url.hostname)
    );
  } catch {
    return false;
  }
}

function isSafeImage(value, maxLength) {
  if (typeof value !== 'string') return { ok: false, reason: 'type' };
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: '' };
  if (trimmed.length > maxLength) return { ok: false, reason: 'size' };
  if (DATA_IMAGE_REGEX.test(trimmed)) return { ok: true, value: trimmed };
  if (isSafeHttpsUrl(trimmed)) return { ok: true, value: trimmed };
  return { ok: false, reason: 'format' };
}

module.exports = {
  DATA_IMAGE_REGEX,
  escapeRegExp,
  isSafeHttpsUrl,
  isSafeImage,
};
