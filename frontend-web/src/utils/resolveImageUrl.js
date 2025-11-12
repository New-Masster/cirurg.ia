import { API_BASE_URL } from '../config';

export default function resolveImageUrl(url) {
  if (!url) return null;
  // data URLs or absolute URLs are returned as-is
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
  // if url starts with a slash, prefix with API_BASE_URL
  if (url.startsWith('/')) return `${API_BASE_URL.replace(/\/$/, '')}${url}`;
  // otherwise, assume it's already usable
  return url;
}
