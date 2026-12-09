/**
 * Resolve relative backend upload paths (e.g. /uploads/file.png)
 * against the backend origin in production (Vercel + Render/Railway).
 */
export const resolveMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/uploads/')) {
    const backendOrigin =
      import.meta.env.VITE_SOCKET_URL ||
      (import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') : '');
    if (backendOrigin && !backendOrigin.startsWith('/')) {
      return `${backendOrigin.replace(/\/$/, '')}${url}`;
    }
  }
  return url;
};
