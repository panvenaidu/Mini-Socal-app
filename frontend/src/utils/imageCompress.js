const MAX_BYTES = 2 * 1024 * 1024;
const TARGET_DATA_URL_LEN = Math.floor(2.2 * 1024 * 1024);
const MAX_DIMENSION = 1600;

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode that image.'));
    img.src = src;
  });
}

/**
 * Reads an image file and automatically resizes/compresses large photos via
 * an offscreen canvas so smartphone photos upload cleanly under the 2MB limit.
 */
export async function prepareImageFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.');
  }

  // Keep animated GIFs intact as long as they fit.
  if (file.type === 'image/gif') {
    if (file.size > MAX_BYTES) {
      throw new Error('GIF must be 2 MB or smaller.');
    }
    const dataUrl = await readAsDataURL(file);
    return { dataUrl, compressed: false };
  }

  const rawDataUrl = await readAsDataURL(file);

  // Small images can go straight through untouched.
  if (file.size <= 900 * 1024 && rawDataUrl.length <= TARGET_DATA_URL_LEN) {
    return { dataUrl: rawDataUrl, compressed: false };
  }

  const img = await loadImage(rawDataUrl);
  let { naturalWidth: w, naturalHeight: h } = img;
  if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(w, h);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if (file.size > MAX_BYTES) throw new Error('Image must be 2 MB or smaller.');
    return { dataUrl: rawDataUrl, compressed: false };
  }

  ctx.drawImage(img, 0, 0, w, h);

  const outputType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
  let quality = 0.84;
  let result = canvas.toDataURL(outputType, quality);

  while (result.length > TARGET_DATA_URL_LEN && quality > 0.45) {
    quality -= 0.12;
    result = canvas.toDataURL('image/jpeg', quality);
  }

  if (result.length > Math.floor(2.75 * 1024 * 1024)) {
    throw new Error('Image is still too large after compression. Try a smaller photo.');
  }

  return { dataUrl: result, compressed: true };
}

/**
 * Resize/compress profile avatar or cover banner images to compact data URLs.
 */
export async function prepareProfileImage(file, { maxDimension = 512, maxBytes = 500 * 1024 } = {}) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.');
  }
  const rawDataUrl = await readAsDataURL(file);
  const img = await loadImage(rawDataUrl);
  let { naturalWidth: w, naturalHeight: h } = img;
  if (w > maxDimension || h > maxDimension) {
    const scale = maxDimension / Math.max(w, h);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process that image.');
  ctx.drawImage(img, 0, 0, w, h);

  const targetLen = Math.floor(maxBytes * 1.35);
  let quality = 0.86;
  let result = canvas.toDataURL('image/webp', quality);
  if (!result.startsWith('data:image/webp')) {
    result = canvas.toDataURL('image/jpeg', quality);
  }
  while (result.length > targetLen && quality > 0.45) {
    quality -= 0.12;
    result = canvas.toDataURL('image/jpeg', quality);
  }
  if (result.length > Math.floor(maxBytes * 1.45)) {
    throw new Error('Image is still too large after compression. Try a smaller photo.');
  }
  return result;
}
