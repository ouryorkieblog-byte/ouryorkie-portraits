// Customer photos and finished portraits both live in your Cloudinary account.
export const CLOUD = process.env.CLOUDINARY_CLOUD_NAME || 'deh5isp3h';
const PRESET = process.env.CLOUDINARY_UPLOAD_PRESET || 'yorkie_portraits';
const PREFIX = `https://res.cloudinary.com/${CLOUD}/image/upload/`;

// "https://res.cloudinary.com/<you>/image/upload/v1/abc.jpg" -> "v1/abc.jpg", or null if it is not yours.
export function toPath(url) {
  if (typeof url !== 'string' || !url.startsWith(PREFIX)) return null;
  const path = url.slice(PREFIX.length);
  return /^[A-Za-z0-9_\-./]+$/.test(path) && !path.includes('..') ? path : null;
}

export const toUrl = path => PREFIX + path;

// Replicate deletes its images after one hour, so keep our own copy.
export async function saveCopy(imageUrl) {
  const form = new FormData();
  form.append('file', imageUrl);
  form.append('upload_preset', PRESET);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: 'POST', body: form });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.secure_url) throw new Error('Could not save the portrait: ' + (data.error?.message || r.status));
  return data.secure_url;
}
