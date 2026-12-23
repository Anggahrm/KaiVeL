/**
 * Convert a shngm.id image URL to go through our local proxy
 * This bypasses hotlink protection from the CDN
 */
export function proxyImg(url: string | null | undefined): string {
  if (!url) return ''
  // Already proxied or relative
  if (url.startsWith('/api/imgproxy') || url.startsWith('/')) return url
  // Only proxy shngm.id domains
  try {
    const parsed = new URL(url)
    const needsProxy = ['shngm.id', 'shngm.io', 'shinigami.asia', 'shinigami.gg'].some(d => parsed.hostname.endsWith(d))
    if (needsProxy) return `/api/imgproxy?url=${encodeURIComponent(url)}`
  } catch {}
  return url
}
